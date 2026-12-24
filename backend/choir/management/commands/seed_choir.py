import io
import math
import os
import struct
import wave
from datetime import date, time, timedelta

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.utils import timezone
from PIL import Image, ImageDraw, ImageFont

from accounts.models import User
from choir.models import (
    ChoirImage,
    Event,
    Leader,
    MusicNote,
    MusicRecording,
    MusicVideo,
    PracticeSchedule,
)


def _make_sample_wav(notes_hz=(261.63, 329.63, 392.00, 523.25), duration_sec=0.7):
    """Create a gentle harmonic chime WAV clip for preview & download testing."""
    sample_rate = 22050
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)
        frames = bytearray()
        for freq in notes_hz:
            n_samples = int(sample_rate * duration_sec)
            for i in range(n_samples):
                t = i / sample_rate
                envelope = math.sin(math.pi * i / n_samples)
                sample = 0.25 * envelope * (
                    math.sin(2 * math.pi * freq * t)
                    + 0.35 * math.sin(2 * math.pi * (freq * 1.5) * t)
                )
                frames.extend(struct.pack("<h", int(max(-1.0, min(1.0, sample)) * 32767)))
        wav_file.writeframes(bytes(frames))
    return buf.getvalue()


def _make_sample_image(title, subtitle, bg_hex="#0F2544", accent_hex="#C89B3C", size=(1200, 800)):
    """Create a crisp branded PNG image for gallery/covers/thumbnails."""
    img = Image.new("RGB", size, bg_hex)
    draw = ImageDraw.Draw(img)

    w, h = size
    # Subtle concentric liturgical arches
    for r, col in ((int(w * 0.42), "#16335B"), (int(w * 0.32), "#1C3F6E"), (int(w * 0.22), "#214A80")):
        cx, cy = w // 2, int(h * 0.52)
        draw.ellipse((cx - r, cy - r, cx + r, cy + r), outline=col, width=3)

    # Outer gold frame
    pad = 44
    draw.rectangle((pad, pad, w - pad, h - pad), outline=accent_hex, width=4)
    draw.rectangle((pad + 12, pad + 12, w - pad - 12, h - pad - 12), outline="#E0B85A", width=1)

    # Small cross motif
    cx = w // 2
    cy = int(h * 0.30)
    draw.rectangle((cx - 4, cy - 36, cx + 4, cy + 36), fill=accent_hex)
    draw.rectangle((cx - 26, cy - 14, cx + 26, cy - 6), fill=accent_hex)

    try:
        font_lg = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", 48)
        font_md = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 26)
        font_sm = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 18)
    except Exception:
        font_lg = ImageFont.load_default()
        font_md = ImageFont.load_default()
        font_sm = ImageFont.load_default()

    top_label = "ST. AUGUSTINE CHAPLAINCY CATHOLIC CHURCH"
    tb = draw.textbbox((0, 0), top_label, font=font_sm)
    draw.text(((w - (tb[2] - tb[0])) // 2, int(h * 0.14)), top_label, fill=accent_hex, font=font_sm)

    tb_t = draw.textbbox((0, 0), title, font=font_lg)
    draw.text(((w - (tb_t[2] - tb_t[0])) // 2, int(h * 0.50)), title, fill="#FAF8F4", font=font_lg)

    tb_s = draw.textbbox((0, 0), subtitle, font=font_md)
    draw.text(((w - (tb_s[2] - tb_s[0])) // 2, int(h * 0.62)), subtitle, fill="#D9CFAF", font=font_md)

    out = io.BytesIO()
    img.save(out, format="PNG")
    return out.getvalue()


def _make_sample_pdf(title, lines):
    """Generate a valid single-page PDF document for sample music notes."""
    def _esc(s):
        return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")

    content_parts = [
        "BT",
        "/F1 18 Tf",
        "54 740 Td",
        f"({_esc(title)}) Tj",
        "/F1 11 Tf",
        "0 -26 Td",
        "(St. Augustine Chaplaincy Catholic Church - Our Lady of Fatima Choir) Tj",
        "0 -24 Td",
    ]
    for line in lines:
        content_parts.append(f"({_esc(line)}) Tj")
        content_parts.append("0 -18 Td")
    content_parts.append("ET")
    stream = "\n".join(content_parts).encode("latin-1", errors="replace")

    objs = [
        b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
        b"2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
        b"3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
        b"/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj\n",
        b"4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
        (
            f"5 0 obj << /Length {len(stream)} >> stream\n".encode("ascii")
            + stream
            + b"\nendstream endobj\n"
        ),
    ]
    pdf = io.BytesIO()
    pdf.write(b"%PDF-1.4\n")
    offsets = []
    for obj in objs:
        offsets.append(pdf.tell())
        pdf.write(obj)
    xref_pos = pdf.tell()
    pdf.write(f"xref\n0 {len(objs) + 1}\n".encode("ascii"))
    pdf.write(b"0000000000 65535 f \n")
    for off in offsets:
        pdf.write(f"{off:010d} 00000 n \n".encode("ascii"))
    pdf.write(
        (
            f"trailer << /Size {len(objs) + 1} /Root 1 0 R >>\n"
            f"startxref\n{xref_pos}\n%%EOF\n"
        ).encode("ascii")
    )
    return pdf.getvalue()


class Command(BaseCommand):
    help = "Seed St. Augustine Chaplaincy Catholic Church (Our Lady of Fatima Choir) portal with sample records and media."

    def handle(self, *args, **options):
        admin_email = os.getenv("SEED_ADMIN_EMAIL", "dennisgitau831@gmail.com")
        admin_username = os.getenv("SEED_ADMIN_USERNAME", "admin")
        admin_full_name = os.getenv("SEED_ADMIN_FULL_NAME", "Gitau Dennis Njoroge")
        admin_phone = os.getenv("SEED_ADMIN_PHONE", "0758506390")
        admin_password = os.getenv("SEED_ADMIN_PASSWORD", "ChangeMe123!")

        admin_user, created = User.objects.get_or_create(
            username=admin_username,
            defaults={
                "email": admin_email,
                "full_name": admin_full_name,
                "role": User.Role.ADMIN,
                "voice_part": User.VoicePart.TENOR,
                "registration_number": "TTU/ADMIN/001",
                "phone_number": admin_phone,
                "faculty_or_course": "Portal Administration",
                "is_approved": True,
                "is_staff": True,
                "is_superuser": True,
            },
        )
        admin_user.email = admin_email
        admin_user.full_name = admin_full_name
        admin_user.role = User.Role.ADMIN
        admin_user.voice_part = User.VoicePart.TENOR
        admin_user.registration_number = "TTU/ADMIN/001"
        admin_user.phone_number = admin_phone
        admin_user.faculty_or_course = "Portal Administration"
        admin_user.is_approved = True
        admin_user.is_active = True
        admin_user.is_staff = True
        admin_user.is_superuser = True
        if created:
            admin_user.set_password(admin_password)
        admin_user.save()
        if created:
            self.stdout.write(self.style.SUCCESS(f"Created admin user: {admin_username}"))

        teacher, t_created = User.objects.get_or_create(
            username="choirmaster",
            defaults={
                "email": "trainer@fatimachoir.ttu.ac.ke",
                "full_name": "Gabriel Otieno",
                "role": User.Role.TEACHER,
                "voice_part": User.VoicePart.BASS,
                "registration_number": "SC211/0042/2023",
                "phone_number": "+254 711 234 567",
                "year_of_study": "Year 4",
                "faculty_or_course": "BSc. Civil Engineering",
                "is_approved": True,
            },
        )
        if t_created:
            teacher.set_password("Trainer123!")
            teacher.save()

        sample_members = [
            ("mary_w", "mary.wanjiku@students.ttu.ac.ke", "Mary Wanjiku", User.VoicePart.SOPRANO, "SC212/0108/2024", "Year 3", "BSc. Nursing", True),
            ("grace_m", "grace.mutua@students.ttu.ac.ke", "Grace Mutua", User.VoicePart.ALTO, "BE214/0023/2025", "Year 2", "B.Ed. Arts", True),
            ("peter_k", "peter.karanja@students.ttu.ac.ke", "Peter Karanja", User.VoicePart.TENOR, "SC215/0089/2024", "Year 3", "BSc. Informatics", True),
            ("faith_n", "faith.nyambura@students.ttu.ac.ke", "Faith Nyambura", User.VoicePart.SOPRANO, "BE211/0054/2026", "Year 1", "B.Com. Finance", False),
            ("samuel_o", "samuel.omondi@students.ttu.ac.ke", "Samuel Omondi", User.VoicePart.INSTRUMENTALIST, "SC213/0071/2023", "Year 4", "BSc. Mining Engineering", True),
        ]
        for uname, email, name, vp, regno, yr, course, approved in sample_members:
            u, c = User.objects.get_or_create(
                username=uname,
                defaults={
                    "email": email,
                    "full_name": name,
                    "role": User.Role.MEMBER,
                    "voice_part": vp,
                    "registration_number": regno,
                    "year_of_study": yr,
                    "faculty_or_course": course,
                    "is_approved": approved,
                },
            )
            if c:
                u.set_password("Member123!")
                u.save()

        # Serving Choir Leaders
        if not Leader.objects.exists():
            leaders_data = [
                ("Fr. Joseph Mwadime", "Choir Patron & Chaplain", "2026/2027", "Chaplaincy", "Guiding the spiritual formation and liturgical mission at St. Augustine Chaplaincy Catholic Church.", 1),
                ("Mary Wanjiku", "Chairperson", "2026/2027", "Soprano", "Oversees choir operations, mass schedules, and St. Augustine Chaplaincy coordination.", 2),
                ("Gabriel Otieno", "Choir Master & Head Trainer", "2026/2027", "Bass", "Directs vocal training, repertoire selection, and SATB harmonies.", 3),
                ("Grace Mutua", "Vice Chairperson", "2026/2027", "Alto", "Supports choir leadership, rehearsals, and member welfare initiatives.", 4),
                ("Peter Karanja", "Secretary & Music Librarian", "2026/2027", "Tenor", "Maintains the members register, meeting minutes, and sheet music archives.", 5),
                ("Samuel Omondi", "Organist & Instrumentalist Lead", "2026/2027", "Instrumentalist", "Leads keyboard accompaniment, percussion, and audio recording sessions.", 6),
            ]
            for name, title, term, vp, bio, order in leaders_data:
                Leader.objects.create(
                    full_name=name,
                    title=title,
                    term=term,
                    voice_part=vp,
                    bio=bio,
                    display_order=order,
                    is_current=True,
                )

        # Practice Schedules
        if not PracticeSchedule.objects.exists():
            schedules = [
                (PracticeSchedule.DayOfWeek.TUESDAY, time(17, 30), time(19, 30), "St. Augustine Chaplaincy Catholic Church", "Full Choir (SATB) — Sunday Mass Repertoire", "Gabriel Otieno", "Please carry printed tonic sol-fa copies for the Offertory hymn."),
                (PracticeSchedule.DayOfWeek.THURSDAY, time(17, 30), time(19, 30), "Taita Taveta University (AB2-003) & St. Augustine Chaplaincy Catholic Church, Voi", "Voice Sectionals (Soprano/Alto & Tenor/Bass)", "Section Leaders", "New members are warmly encouraged to join voice placement at 5:15 PM."),
                (PracticeSchedule.DayOfWeek.SATURDAY, time(14, 0), time(16, 30), "St. Augustine Chaplaincy Catholic Church", "Full Dress Rehearsal & Instrumentalists Sync", "Gabriel Otieno", "Choir uniforms are confirmed on the final Saturday of every month."),
                (PracticeSchedule.DayOfWeek.SUNDAY, time(8, 30), time(11, 30), "St. Augustine Chaplaincy Catholic Church", "Warm-up & University Sunday Mass Animation", "Choir Patron & Leaders", "Arrive 30 minutes early for vocal warm-up and hymn sequence check."),
            ]
            for day, start, end, venue, focus, trainer, notice in schedules:
                PracticeSchedule.objects.create(
                    day_of_week=day,
                    start_time=start,
                    end_time=end,
                    venue=venue,
                    focus=focus,
                    trainer_name=trainer,
                    notice=notice,
                    is_active=True,
                    updated_by=admin_user,
                )

        # Event Updates
        if not Event.objects.exists():
            today = timezone.localdate()
            events_data = [
                ("University Sunday Thanksgiving Mass", Event.Category.MASS, today + timedelta(days=5), time(9, 0), time(11, 30), "St. Augustine Chaplaincy Catholic Church", "All choir members are requested to arrive by 8:15 AM in navy-blue and gold uniform for our semester Thanksgiving Mass.", True),
                ("Our Lady of Fatima Music Video Shoot", Event.Category.CONCERT, today + timedelta(days=14), time(7, 30), time(16, 0), "Taita Hills Scenic Grounds", "Official shooting of our new Marian medley! Call time is 7:30 AM at the St. Augustine Chaplaincy parking. Uniform and water bottle required.", True),
                ("Choir Annual General Meeting", Event.Category.MEETING, today + timedelta(days=21), time(15, 0), time(17, 0), "Lecture Hall 4", "Review of semester achievements, upcoming diocesan music festival budget, and member feedback session.", False),
                ("Voi Deanery Choir Retreat & Workshop", Event.Category.RETREAT, today + timedelta(days=35), time(8, 30), time(17, 0), "Mwatate Parish Grounds", "Full-day liturgical singing workshop, vocal health masterclass, and fellowship with neighboring parish choirs.", False),
            ]
            for title, cat, edate, st, et, venue, desc, pinned in events_data:
                Event.objects.create(
                    title=title,
                    category=cat,
                    event_date=edate,
                    start_time=st,
                    end_time=et,
                    venue=venue,
                    description=desc,
                    is_pinned=pinned,
                    is_published=True,
                    created_by=admin_user,
                )

        # Music Recordings
        if not MusicRecording.objects.exists():
            recs = [
                ("Ave Maria (Fatima Arrangement)", "Arr. Gabriel Otieno", MusicRecording.Category.MARIAN, MusicRecording.VoiceFocus.ALL, "03:48", (261.63, 329.63, 392.00, 440.00, 523.25), "Marian hymn recorded during our chapel acoustic session. Soft legato phrasing throughout.", True, 18),
                ("Twendeni Nyumbani Mwa Bwana", "Traditional Swahili", MusicRecording.Category.ENTRANCE, MusicRecording.VoiceFocus.ALL, "04:12", (293.66, 369.99, 440.00, 587.33), "Joyful entrance procession with percussion accompaniment.", False, 14),
                ("Twaomba Baraka (Soprano Guide)", "Fr. A. Kayombo", MusicRecording.Category.OFFERTORY, MusicRecording.VoiceFocus.SOPRANO, "02:55", (392.00, 493.88, 587.33, 783.99), "Soprano practice guide for offertory harmony rehearsals.", False, 9),
            ]
            for idx, (title, comp, cat, vf, dur, freqs, notes, feat, dls) in enumerate(recs, start=1):
                wav_bytes = _make_sample_wav(freqs)
                cover_bytes = _make_sample_image(title, f"{comp} • {dur}", "#0F2544", "#C89B3C", (800, 800))
                rec = MusicRecording(
                    title=title,
                    composer=comp,
                    category=cat,
                    voice_focus=vf,
                    duration=dur,
                    lyrics_or_notes=notes,
                    recorded_date=date(2026, 11, idx * 5),
                    is_featured=feat,
                    download_count=dls,
                    uploaded_by=admin_user,
                )
                rec.audio_file.save(f"fatima_recording_{idx}.wav", ContentFile(wav_bytes), save=False)
                rec.cover_image.save(f"fatima_cover_{idx}.png", ContentFile(cover_bytes), save=False)
                rec.save()

        # Shooted Music Videos (metadata + thumbnails + external links ready for real MP4 uploads)
        if not MusicVideo.objects.exists():
            videos = [
                ("Hail Queen of Fatima (Official Shoot)", MusicVideo.Category.MUSIC_VIDEO, "Shot on location in the scenic Taita Hills featuring full SATB choir and keyboard accompaniment.", "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "Taita Hills, Voi", date(2026, 10, 13), True, 21),
                ("Sunday Mass Entrance Procession (Live)", MusicVideo.Category.LIVE_MASS, "Live capture from St. Augustine Chaplaincy Catholic Church opening of the semester Mass.", "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "St. Augustine Chaplaincy Catholic Church", date(2026, 11, 2), False, 11),
            ]
            for idx, (title, cat, desc, url, loc, sdate, feat, dls) in enumerate(videos, start=1):
                thumb = _make_sample_image(title[:28], loc, "#16335B", "#E0B85A", (1280, 720))
                vid = MusicVideo(
                    title=title,
                    category=cat,
                    description=desc,
                    external_url=url,
                    location=loc,
                    shoot_date=sdate,
                    is_featured=feat,
                    download_count=dls,
                    uploaded_by=admin_user,
                )
                vid.thumbnail.save(f"fatima_video_thumb_{idx}.png", ContentFile(thumb), save=False)
                vid.save()

        # Choir Gallery Images
        if not ChoirImage.objects.exists():
            images = [
                ("Fatima Choir Group Portrait", ChoirImage.Album.PORTRAIT, "Full choir portrait outside St. Augustine Chaplaincy Catholic Church.", "St. Augustine Chaplaincy Catholic Church", date(2026, 10, 13), "#0F2544", "#C89B3C", 16),
                ("Evening Sectional Rehearsal", ChoirImage.Album.REHEARSAL, "Soprano and Alto voices rehearsing liturgical harmonies.", "Taita Taveta University (AB2-003) & St. Augustine Chaplaincy Catholic Church, Voi", date(2026, 11, 6), "#1B3A63", "#E0B85A", 8),
                ("Taita Hills Video Shoot", ChoirImage.Album.CONCERT, "Behind the scenes during our annual Marian music video shoot.", "Taita Hills", date(2026, 10, 19), "#102A43", "#C89B3C", 12),
                ("Sunday Mass Ministry", ChoirImage.Album.MASS, "Leading the congregation in joyful song.", "St. Augustine Chaplaincy Catholic Church", date(2026, 11, 15), "#16335B", "#DFB760", 10),
            ]
            for idx, (title, album, cap, loc, tdate, bg, acc, dls) in enumerate(images, start=1):
                img_bytes = _make_sample_image(title, loc, bg, acc, (1200, 800))
                ci = ChoirImage(
                    title=title,
                    album=album,
                    caption=cap,
                    location=loc,
                    taken_date=tdate,
                    download_count=dls,
                    uploaded_by=admin_user,
                )
                ci.image.save(f"fatima_gallery_{idx}.png", ContentFile(img_bytes), save=False)
                ci.save()

        # Music Notes (for teachers & member training downloads)
        if not MusicNote.objects.exists():
            notes = [
                (
                    "Missa Fatima - Kyrie & Sanctus",
                    "Arr. Gabriel Otieno",
                    MusicNote.NotationType.STAFF,
                    MusicNote.VoicePart.FULL,
                    "Mass Parts",
                    "F Major",
                    "Andante (78 BPM)",
                    "Focus on balanced dynamics between Tenor and Bass in measures 12-24.",
                    24,
                    [
                        "Key: F Major | Tempo: Andante (78 BPM) | Voice: Full SATB",
                        "Liturgical Use: Ordinary Time & Marian Feast Masses",
                        "Soprano:  s | d' - . t : l . s | f - . m : r - | d - : -",
                        "Alto:     m | f - . s : f . m | r - . d : t, - | d - : -",
                        "Tenor:    d | l - . t : d' . s | l - . s : f - | m - : -",
                        "Bass:     d | f - . r : d . m | f - . s : s, - | d - : -",
                        "Trainer Tip: Breathe together before 'Kyrie eleison' refrain.",
                    ],
                ),
                (
                    "Pokea Sifa Zetu (Tonic Sol-fa)",
                    "Fr. E. Mkwizu",
                    MusicNote.NotationType.SOLFA,
                    MusicNote.VoicePart.FULL,
                    "Offertory",
                    "G Major",
                    "Moderato (96 BPM)",
                    "Ideal for quick rehearsal with new first-year members learning tonic sol-fa.",
                    31,
                    [
                        "Key: G Major | Time: 4/4 | Tempo: Moderato (96 BPM)",
                        "Refrain: d : d | r : m | s : - . f | m : -",
                        "Words:   Po-ke - a  si - fa   ze - tu   Bwa-na",
                        "Dynamics: Verse 1 mf (soft build), Refrain f (joyful full choir).",
                        "Repeat chorus twice after the final verse with gentle ritardando.",
                    ],
                ),
                (
                    "Vocal Warm-Up & Breathing Guide",
                    "Choir Training Team",
                    MusicNote.NotationType.TRAINING,
                    MusicNote.VoicePart.FULL,
                    "Training",
                    "C Major",
                    "Flexible",
                    "10-minute warm-up routine for teachers before every Tuesday & Thursday practice.",
                    19,
                    [
                        "1. Posture & Diaphragmatic Breathing (2 mins)",
                        "   Inhale 4 counts, hiss out softly for 8, 12, then 16 counts.",
                        "2. Gentle Lip Trills & Humming (3 mins)",
                        "   Slide smoothly up a 5th: C - D - E - F - G - F - E - D - C.",
                        "3. Vowel Unity Exercise (3 mins)",
                        "   Sing 'Mee - May - Mah - Moh - Moo' on a sustained pitch.",
                        "4. Four-Part Chord Tuning (2 mins)",
                        "   Bass on C, Tenor on G, Alto on E, Soprano on C'.",
                    ],
                ),
            ]
            for idx, (title, comp, ntype, vp, lcat, key_sig, tempo, tip, dls, pdf_lines) in enumerate(notes, start=1):
                pdf_bytes = _make_sample_pdf(title, pdf_lines)
                mn = MusicNote(
                    title=title,
                    composer=comp,
                    notation_type=ntype,
                    voice_part=vp,
                    liturgical_category=lcat,
                    key_signature=key_sig,
                    tempo=tempo,
                    teaching_notes=tip,
                    download_count=dls,
                    uploaded_by=teacher,
                )
                mn.note_file.save(f"fatima_note_{idx}.pdf", ContentFile(pdf_bytes), save=False)
                mn.save()

        self.stdout.write(
            self.style.SUCCESS(
                "Seed complete! Existing admin credentials were preserved; trainer and member sample credentials are unchanged."
            )
        )
