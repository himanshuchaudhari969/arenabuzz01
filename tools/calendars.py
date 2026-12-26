"""Builds the PDFs behind the "Annual calendar" button of the tournaments pages.

    pip install reportlab
    python tools/calendars.py <folder with Poppins_400Regular.ttf and Poppins_700Bold.ttf>

Writes frontend/public/files/<game>-calendar-<year>.pdf: bgmi 2026 and 2027, free-fire 2027. The fonts are free (Google Fonts, or the
npm package @expo-google-fonts/poppins). A new date: change the lists below, set AS_OF and run it again.
"""
import sys
from datetime import date
from pathlib import Path

from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Flowable, KeepTogether, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

AS_OF = "26 December 2026"
OUT = Path(__file__).resolve().parent.parent / "frontend/public/files"

INK, MUTED, LINE, BAND = (HexColor(c) for c in ("#1B2430", "#5B6675", "#D5DAE1", "#F3F5F9"))
COLOR = {
    "BGIS": "#0B7A75", "BMPS": "#C2410C", "BMSD": "#1D4ED8", "BMIC": "#7E22CE",
    "FFWS": "#0B7A75", "Esports": "#C2410C", "Global": "#1D4ED8",
    "PMGO": "#0B7A75", "PMWC": "#C2410C", "PMWI": "#C2410C", "PMGC": "#1D4ED8",
}
OTHER = "#475569"
LEFT, WIDTH = 51.4, A4[0] - 2 * 51.4
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()


def color_of(name):
    return COLOR.get(name.split()[0], OTHER)


def style(size=9, bold=False, color=INK, leading=None):
    return ParagraphStyle("s", fontName="Pop-B" if bold else "Pop", fontSize=size, leading=leading or size * 1.39, textColor=color)


class Timeline(Flowable):
    """One year as 12 columns. A row is (name, start, end, label, sure) or a plain string for a group heading.
    sure=False draws a dashed box: a guess from past years, or only a season is known."""

    ROW, HEAD, NAMES = 19, 16, 132

    def __init__(self, year, rows):
        super().__init__()
        self.year, self.rows = year, rows
        self.width, self.height = WIDTH, self.HEAD + self.ROW * len(rows)

    def x(self, day):
        month = (self.width - self.NAMES) / 12
        days = (date(day.year + day.month // 12, day.month % 12 + 1, 1) - day.replace(day=1)).days
        return self.NAMES + month * (day.month - 1 + (day.day - 1) / days)

    def draw(self):
        c, bottom = self.canv, 0
        month = (self.width - self.NAMES) / 12
        c.setFont("Pop-B", 8.5)
        c.setFillColor(MUTED)
        for i, name in enumerate(MONTHS):
            c.drawCentredString(self.NAMES + month * (i + 0.5), self.height - 9, name)
        c.setStrokeColor(LINE)
        c.setLineWidth(0.6)
        for i in range(13):
            c.line(self.NAMES + month * i, bottom, self.NAMES + month * i, self.height - self.HEAD)
        for i, row in enumerate(self.rows):
            y = self.height - self.HEAD - self.ROW * (i + 1)
            if isinstance(row, str):
                c.setFillColor(BAND)
                c.rect(0, y, self.width, self.ROW, stroke=0, fill=1)
                c.setFillColor(INK)
                c.setFont("Pop-B", 9)
                c.drawString(5, y + 6.5, row)
            else:
                self.bar(y, *row)
            c.setStrokeColor(LINE)
            c.setLineWidth(0.6)
            c.line(0, y, self.width, y)

    def bar(self, y, name, start, end, label, sure):
        c = self.canv
        c.setFillColor(INK)
        c.setFont("Pop-B", 9)
        c.drawString(5, y + 6.5, name)
        x1 = self.x(start) + 0.8
        x2 = max(self.x(end) + (self.width - self.NAMES) / 365 - 0.8, x1 + 4)
        color = HexColor(color_of(name))
        c.saveState()
        c.setStrokeColor(color)
        c.setLineWidth(1.1)
        c.setFillColor(color if sure else white)
        if not sure:
            c.setDash(3, 2)
        c.roundRect(x1, y + 3.5, x2 - x1, self.ROW - 7, 2.5, fill=1)
        c.restoreState()
        text = pdfmetrics.stringWidth(label, "Pop-B", 8)
        c.setFont("Pop-B", 8)
        if text + 6 <= x2 - x1:
            c.setFillColor(white if sure else color)
            c.drawCentredString((x1 + x2) / 2, y + 6.7, label)
            return
        # Too short for its label: write it beside the bar, over the grid lines.
        left = x1 - text - 5 if x1 - text - 5 > self.NAMES else x2 + 5
        c.setFillColor(white)
        c.rect(left - 1, y + 4, text + 2, self.ROW - 8, stroke=0, fill=1)
        c.setFillColor(color)
        c.drawString(left, y + 6.7, label)


class Legend(Flowable):
    def __init__(self, sure, guess=None):
        super().__init__()
        self.items = [(sure, True)] + ([(guess, False)] if guess else [])
        self.width, self.height = WIDTH, 18

    def draw(self):
        c, x = self.canv, 132
        for text, sure in self.items:
            c.saveState()
            c.setStrokeColor(INK)
            c.setFillColor(INK if sure else white)
            if not sure:
                c.setDash(3, 2)
            c.roundRect(x, 2, 16, 9, 2, fill=1)
            c.restoreState()
            c.setFillColor(MUTED)
            c.setFont("Pop", 8.5)
            c.drawString(x + 21, 3.5, text)
            x += 21 + pdfmetrics.stringWidth(text, "Pop", 8.5) + 24


def heading(text):
    return [Spacer(1, 12), Paragraph(text, style(13.5, bold=True)), Spacer(1, 6)]


def note(text):
    return [Spacer(1, 7), Paragraph(text, style(8.5, color=MUTED, leading=12.5))]


def table(columns, widths, rows, bold=()):
    """A row that is a plain string is a group heading. The first column gets the event's color."""
    total = sum(widths)
    data = [[Paragraph(c, style(bold=True, color=white)) for c in columns]]
    commands = [
        ("BACKGROUND", (0, 0), (-1, 0), INK), ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LINEBELOW", (0, 1), (-1, -1), 0.5, LINE), ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4), ("TOPPADDING", (0, 0), (-1, -1), 3.4), ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]
    for i, row in enumerate(rows, 1):
        if isinstance(row, str):
            data.append([Paragraph(row, style(bold=True))] + [""] * (len(columns) - 1))
            commands += [("SPAN", (0, i), (-1, i)), ("BACKGROUND", (0, i), (-1, i), BAND)]
        else:
            data.append(
                [Paragraph(row[0], style(bold=True, color=HexColor(color_of(row[0]))))]
                + [Paragraph(cell, style(bold=j in bold)) for j, cell in enumerate(row[1:], 1)]
            )
    return Table(data, [w / total * WIDTH for w in widths], repeatRows=1, style=TableStyle(commands))


# File name and title of each game.
GAMES = {"bgmi": "BGMI and PUBG Mobile", "free-fire": "Free Fire"}


def build(game, year, subtitle, story):
    def footer(c, doc):
        c.setFont("Pop", 8)
        c.setFillColor(MUTED)
        c.drawString(LEFT, 26, f"{GAMES[game]} {year}")
        c.drawCentredString(A4[0] / 2, 26, "arenabuzz.in")
        c.drawRightString(A4[0] - LEFT, 26, f"Page {doc.page}")

    title = f"{GAMES[game]} {year} Calendar"
    path = OUT / f"{game}-calendar-{year}.pdf"
    doc = SimpleDocTemplate(
        str(path), pagesize=A4, title=title, author="ArenaBuzz", leftMargin=LEFT - 6, rightMargin=LEFT - 6, topMargin=38, bottomMargin=44
    )
    top = [Paragraph(title, style(20, bold=True)), Spacer(1, 2), Paragraph(f"{subtitle} Information as of {AS_OF}.", style(9.5, color=MUTED))]
    doc.build(top + story, onFirstPage=footer, onLaterPages=footer)
    print(path.name, doc.page, "pages")


NAMES = [
    ("BGIS", "Battlegrounds Mobile India Series", "2021"),
    ("BMPS", "Battlegrounds Mobile India Pro Series", "2022"),
    ("BMSD", "Battlegrounds Mobile India Showdown", "2022"),
    ("BMIC", "BGMI International Cup", "2025"),
    ("BGMS", "BGMI Masters Series", "2022"),
    ("CEGC", "Chennai Esports Global Championship", "2025 (BGMI)"),
    ("PMGO", "PUBG Mobile Global Open", "2024"),
    ("PMWC", "PUBG Mobile World Cup (called PMWI, World Invitational, until 2023)", "2021"),
    ("PMGC", "PUBG Mobile Global Championship", "2020"),
]


def names():
    return KeepTogether(heading("What the names mean") + [table(["Short", "Full name", "First held"], [80, 330, 82], NAMES)])


def bgmi_2027():
    d = lambda month, day: date(2027, month, day)
    rows = [
        "India",
        ("Skyesports Champ.", d(1, 1), d(1, 14), "until 14 Jan", True),
        ("BGIS", d(1, 15), d(4, 4), "15 Jan – 4 Apr", True),
        ("BMPS", d(5, 1), d(6, 30), "May – Jun", False),
        ("BGMS", d(8, 1), d(9, 15), "Aug – Sep", False),
        ("BMSD", d(9, 15), d(10, 20), "Sep – Oct", False),
        ("BMIC", d(10, 28), d(11, 5), "End of Oct", False),
        ("CEGC", d(11, 1), d(12, 15), "Nov – Dec", False),
        "International",
        ("PMGO Season 1", d(5, 1), d(5, 31), "May", True),
        ("PMWC", d(6, 1), d(8, 31), "Summer", False),
        ("PMGO Season 2", d(10, 1), d(10, 31), "Oct", True),
        ("PMGC", d(11, 1), d(12, 31), "Nov – Dec", True),
    ]
    soon = "—"
    events = [
        "India: announced",
        ("Skyesports Champ.", "27 Dec 2026 – 14 Jan 2027", "Online", "Grand Finale 11 – 14 Jan"),
        ("BGIS 2027", "15 Jan – 4 Apr 2027", "Final in Surat", "Prize pool starts at ₹2 crore"),
        "India: 2027 dates not announced yet",
        ("BMPS", "Usually May – Jun", soon, "2026: 6 May – 21 Jun, Jaipur"),
        ("BGMS", "Usually Aug – Sep", soon, "2026: 10 Aug – 6 Sep, Delhi NCR"),
        ("BMSD", "Usually Sep – Oct", soon, "2026: 22 Sep – 18 Oct, Hyderabad"),
        ("BMIC", "Usually end of Oct", soon, "2026: 30 Oct – 1 Nov, Mumbai"),
        ("CEGC", "Usually Nov – Dec", soon, "2026: 3 Nov – 13 Dec, online"),
        "International: month announced, exact dates to come",
        ("PMGO Season 1", "May 2027", "Indonesia", "Opening global event"),
        ("PMWC", "Summer 2027", soon, "2026: 6 – 16 Aug, Paris"),
        ("PMGO Season 2", "October 2027", soon, "Second global event"),
        ("PMGC", "Nov – Dec 2027", "Egypt", "Finals in December"),
    ]
    bgis = [
        ("Registration", "27 Dec 2026 – 10 Jan 2027", "Open to all eligible squads"),
        ("In-game qualifiers", "15 – 21 Jan", "1,024 teams go to Round 1"),
        ("The Grind, week 1", "25 – 28 Jan", "64 teams"),
        ("Round 1", "28 Jan – 4 Feb", "1,024 teams, 496 go to Round 2"),
        ("The Grind, week 2", "29 Jan – 1 Feb", "Top 32 go to week 3"),
        ("The Grind, week 3", "2 – 5 Feb", "Top 24 go to week 4"),
        ("The Grind, week 4", "6 – 9 Feb", "Top 8 go to Grind Lane 2"),
        ("Round 2", "11 – 14 Feb", "512 teams, 224 go to Round 3"),
        ("Grind Lane 1", "15 – 18 Feb", "Top 8 go to Grind Lane 2"),
        ("Round 3", "22 – 25 Feb", "256 teams, 120 go to Round 4"),
        ("Grind Lane 2", "27 – 28 Feb", "Top 8 go to the Quarter Finals"),
        ("Round 4", "4 – 7 Mar", "Top 40 go to the Quarter Finals"),
        ("Quarter Finals", "11 – 14 Mar", "48 teams, top 6 go to the Grand Finals"),
        ("Semi Finals", "24 – 27 Mar", "32 teams, top 6 go to the Grand Finals"),
        ("Survival Stage", "28 – 29 Mar", "16 teams, top 4 go to the Grand Finals"),
        ("Grand Finals", "2 – 4 Apr", "16 teams, Surat"),
    ]
    build("bgmi", 2027, "The major tournaments held every year, in India and worldwide.", [
        *heading("The year at a glance"),
        Timeline(2027, rows),
        Spacer(1, 5),
        Legend("Dates or month announced", "Dates not fixed yet"),
        *heading("Tournaments"),
        table(["Event", "When", "Where", "Good to know"], [112, 134, 76, 174], events),
        *note("Usual months come from past years and are not announced dates. — means the place is not announced yet."),
        PageBreak(),
        *heading("BGIS 2027 schedule"),
        table(["Stage", "Dates", "Teams"], [140, 150, 202], bgis),
        names(),
        *note("BGMI slots at the 2027 international events are not confirmed. Dates can change: check the organiser before you plan."),
        *note("<b>Sources:</b> KRAFTON India announcement (FoneArena, SportsTiger, TalkEsport), PUBG Mobile Esports 2027 roadmap "
              "(GamingonPhone, TalkEsport), Sportskeeda, Liquipedia."),
    ])


def bgmi_2026():
    d = lambda month, day: date(2026, month, day)
    rows = [
        "India",
        ("BGIS", d(1, 8), d(3, 29), "8 Jan – 29 Mar", True),
        ("BMPS", d(5, 6), d(6, 21), "6 May – 21 Jun", True),
        ("BGMS", d(8, 10), d(9, 6), "10 Aug – 6 Sep", True),
        ("BMSD", d(9, 22), d(10, 18), "22 Sep – 18 Oct", True),
        ("BMIC", d(10, 30), d(11, 1), "30 Oct – 1 Nov", True),
        ("CEGC", d(11, 3), d(12, 13), "3 Nov – 13 Dec", True),
        ("Google Play Arena", d(12, 15), d(12, 20), "15 – 20 Dec", True),
        "International",
        ("PMGO Season 1", d(6, 2), d(6, 7), "2 – 7 Jun", True),
        ("PMWC", d(8, 6), d(8, 16), "6 – 16 Aug", True),
        ("PMGO Season 2", d(10, 20), d(10, 25), "20 – 25 Oct", True),
        ("PMGC", d(11, 26), d(12, 13), "26 Nov – 13 Dec", True),
    ]
    season = [
        "India",
        ("BGIS", "Chennai", "₹4 crore", "Team SouL", "Genesis Esports"),
        ("BMPS", "Jaipur", "₹4 crore", "GodLike Esports", "Divine Gaming"),
        ("BGMS", "Delhi NCR", "₹1.01 crore", "Nebula Esports", "Gladiators Esports"),
        ("BMSD", "Hyderabad", "₹1 crore", "Team SouL", "Gladiators Esports"),
        ("BMIC", "Mumbai", "₹1 crore", "Nongshim RedForce", "DRX"),
        ("CEGC", "Online", "₹80 lakh", "GodLike Esports", "Team Outrage"),
        ("Google Play Arena", "Mumbai", "₹28 lakh", "Orangutan", "Team SouL"),
        "International",
        ("PMGO Season 1", "Jakarta", "$500,000", "4Thrives Esports", "ULF Esports"),
        ("PMWC", "Paris", "$3,025,000", "S2G Esports", "Nongshim RedForce"),
        ("PMGO Season 2", "Lahore", "$500,000", "Wolves Esports", "AK Gold Esports"),
        ("PMGC", "Istanbul", "$3,000,000", "Dplus KIA", "Gaming Stars"),
    ]
    official = [
        "BGIS",
        ("BGIS 2026", "29 Mar 2026", "Chennai", "₹4 crore", "Team SouL", "Genesis Esports"),
        ("BGIS 2025", "27 Apr 2025", "Kolkata", "₹3.21 crore", "Team Versatile", "GodLike Esports"),
        ("BGIS 2024", "30 Jun 2024", "Hyderabad", "₹2 crore", "Team XSpark", "Global Esports"),
        ("BGIS 2023", "15 Oct 2023", "Mumbai", "₹2 crore", "Gladiators Esports", "Big Brother"),
        ("BGIS 2021", "16 Jan 2022", "Online", "₹1 crore", "Skylightz Gaming", "TSM"),
        "BMPS",
        ("BMPS 2026", "21 Jun 2026", "Jaipur", "₹4 crore", "GodLike Esports", "Divine Gaming"),
        ("BMPS 2025", "6 Jul 2025", "New Delhi", "₹4 crore", "Team Aryan x TMG", "NoNx Esports"),
        ("BMPS 2024", "29 Sep 2024", "Kochi", "₹2 crore", "Team XSpark", "Numen Gaming"),
        ("BMPS 2023", "17 Dec 2023", "Ahmedabad", "₹1 crore", "Blind Esports", "Gladiators Esports"),
        ("BMPS 2022", "12 Jun 2022", "Online", "₹2 crore", "Team SouL", "OR Esports"),
        "BMSD",
        ("BMSD 2026", "18 Oct 2026", "Hyderabad", "₹1 crore", "Team SouL", "Gladiators Esports"),
        ("BMSD 2025", "12 Oct 2025", "Hyderabad", "₹1 crore", "Orangutan", "K9 Esports"),
        ("BMSD 2022", "24 Jul 2022", "Delhi NCR", "₹15 lakh", "7Sea Esports", "Orangutan"),
        "BMIC",
        ("BMIC 2026", "1 Nov 2026", "Mumbai", "₹1 crore", "Nongshim RedForce", "DRX"),
        ("BMIC 2025", "2 Nov 2025", "New Delhi", "₹1 crore", "DRX", "True Rippers"),
    ]
    third_party = [
        "BGMI Masters Series (NODWIN Gaming)",
        ("BGMS 2026", "6 Sep 2026", "Delhi NCR", "₹1.01 crore", "Nebula Esports", "Gladiators Esports"),
        ("BGMS 2025", "14 Sep 2025", "Delhi NCR", "About ₹1.4 crore", "K9 Esports", "Sinewy Esports"),
        ("BGMS 2024", "11 Aug 2024", "Delhi NCR", "₹1 crore", "Team SouL", "Entity Gaming"),
        ("BGMS 2023", "27 Aug 2023", "—", "₹2.1 crore", "Gladiators Esports", "Orangutan"),
        ("BGMS 2022", "17 Jul 2022", "—", "₹1.5 crore", "Global Esports", "GodLike Esports"),
        "Chennai Esports Global Championship (Skyesports)",
        ("CEGC 2026", "13 Dec 2026", "Online", "₹80 lakh", "GodLike Esports", "Team Outrage"),
        ("CEGC 2025", "16 Nov 2025", "Chennai", "₹50 lakh", "Team SouL", "True Rippers"),
        "Skyesports Championship",
        ("2024 edition", "18 May 2025", "India", "About ₹15 lakh", "Vasista Esports", "Autobotz Esports"),
        ("5.0", "5 Nov 2023", "Bengaluru", "₹1.25 crore", "Blind Esports", "Revenant Esports"),
        ("3.0", "12 Sep 2021", "—", "—", "GodLike Esports", "—"),
        "Google Play Arena",
        ("GPA 2026", "20 Dec 2026", "Mumbai", "₹28 lakh", "Orangutan", "Team SouL"),
    ]
    world_new = [
        "2026",
        ("PMGC 2026", "26 Nov – 13 Dec", "Istanbul", "$3,000,000", "Dplus KIA", "Gaming Stars"),
        ("PMGO 2026 S2", "20 – 25 Oct", "Lahore", "$500,000", "Wolves Esports", "AK Gold Esports"),
        ("PMWC 2026", "6 – 16 Aug", "Paris", "$3,025,000", "S2G Esports", "Nongshim RedForce"),
        ("PMGO 2026 S1", "2 – 7 Jun", "Jakarta", "$500,000", "4Thrives Esports", "ULF Esports"),
        "2025",
        ("PMGC 2025", "24 Nov – 14 Dec", "Bangkok", "$3,000,000", "Alpha7 Esports", "ULF Esports"),
        ("PMWC 2025", "25 Jul – 3 Aug", "Riyadh", "$3,050,000", "Yangon Galacticos", "Weibo Gaming"),
        ("Hong Kong Invitational", "27 – 29 Jun", "Hong Kong", "$418,264", "Weibo Gaming", "Influence Rage"),
        ("PMGO 2025", "12 – 13 Apr", "Tashkent", "$500,000", "Regnum Carya", "Nigma Galaxy"),
        "2024",
        ("PMGC 2024", "31 Oct – 8 Dec", "Kuala Lumpur, London", "$3,000,000", "Dplus KIA", "Regnum Carya Bra"),
        ("PMWC 2024", "19 – 28 Jul", "Riyadh", "$3,050,000", "Alpha7 Esports", "REJECT"),
        ("PMGO 2024", "5 – 7 Apr", "São Paulo", "$500,000", "REJECT", "—"),
        "2023",
        ("PMGC 2023", "2 Nov – 10 Dec", "Kuala Lumpur, Istanbul", "$3,000,000", "IHC Esports", "Stalwart Esports"),
        ("PMWI 2023", "14 – 16 Jul", "Riyadh", "$2,000,000", "Vampire Esports", "Six Two Eight"),
        ("PMWI 2023 Allstars", "11 – 13 Jul", "Riyadh", "$1,000,000", "Vampire Esports", "Dplus KIA"),
    ]
    world_old = [
        "2022",
        ("PMGC 2022", "10 Nov – 8 Jan 2023", "Kuala Lumpur, Jakarta", "$4,000,000", "S2G Esports", "DRS Gaming"),
        ("PMWI 2022", "11 – 13 Aug", "Riyadh", "$2,000,000", "Vampire Esports", "Team Falcons"),
        "2021",
        ("PMGC 2021", "30 Nov – 23 Jan 2022", "Multiple regions", "$6,000,000", "Nova Esports", "Natus Vincere"),
        ("PMWI 2021 East", "July", "East division", "$3,000,000 (charity, East + West)", "Valdus Esports", "—"),
        ("PMWI 2021 West", "July", "West division", "Shared with East", "Alpha7 Esports", "—"),
        "2020",
        ("PMGC 2020", "24 Nov – 26 Jan 2021", "UAE + regions", "$2,000,000", "Nova XQF", "Four Angry Men"),
        ("World League East", "11 Jul – 9 Aug", "East division", "$425,000", "Bigetron RA", "Orange Rock"),
        ("World League West", "11 Jul – 9 Aug", "West division", "$425,000", "Futbolist", "Loops"),
        "2019",
        ("PMCO Fall Finals", "29 Nov – 1 Dec", "Kuala Lumpur", "—", "Bigetron RA", "—"),
        ("PMCO Spring Finals", "26 – 28 Jul", "Berlin", "—", "Top Esports", "—"),
    ]
    india = (["Event", "Ended on", "Final", "Prize pool", "Winner", "Runner-up"], [66, 74, 72, 86, 104, 96])
    world = (["Event", "Dates", "Location", "Prize pool", "Winner", "Runner-up"], [88, 82, 78, 74, 88, 88])
    build("bgmi", 2026, "The full season, and major winners since 2019.", [
        *heading("The year at a glance"),
        Timeline(2026, rows),
        *heading("2026 winners"),
        table(["Event", "Final", "Prize pool", "Winner", "Runner-up"], [104, 78, 84, 116, 112], season, bold={3}),
        PageBreak(),
        *heading("India: official tournaments (KRAFTON India)"),
        table(*india, official, bold={4}),
        *note("Most official titles: Team SouL 3 (BMPS 2022, BGIS 2026, BMSD 2026), Team XSpark 2 (BGIS 2024, BMPS 2024). BGIS was not held "
              "in 2022, and BMSD was not held in 2023 or 2024. BGMI was banned in India in July 2022 and relaunched in 2023."),
        PageBreak(),
        *heading("India: major third-party tournaments"),
        table(*india, third_party, bold={4}),
        *note("— means the detail could not be confirmed. “About” marks amounts converted from US dollar figures. Skyesports Championship "
              "shows only the editions whose BGMI results could be confirmed."),
        names(),
        PageBreak(),
        *heading("International: 2023 to 2026"),
        table(*world, world_new, bold={4}),
        *note("Locations show the league stage, then the finals, where they differ. BMIC is in the India list."),
        PageBreak(),
        *heading("International: 2019 to 2022"),
        table(*world, world_old, bold={4}),
        *note("— means the detail could not be confirmed. Prize pools are in US dollars unless marked ₹. Regional leagues, national events "
              "and the 2018 Star Challenge are not listed."),
        *note("<b>Sources:</b> KRAFTON India Esports, Liquipedia, TalkEsport, Sportskeeda, Sports Dunia, GamingonPhone, InsideSport, "
              "SportsAdda, Esports Charts, eSportsAmaze, Wikipedia and the Esports World Cup site."),
    ])


def free_fire_2027():
    d = lambda month, day: date(2027, month, day)
    rows = [
        "India",
        ("FFWS India Spring", d(1, 9), d(4, 30), "9 Jan – April", True),
        ("FFWS India Fall", d(8, 15), d(9, 30), "Aug – Sep", False),
        "International",
        ("Regional leagues, Spring", d(3, 20), d(6, 15), "Mar – Jun", False),
        ("Esports World Cup", d(7, 1), d(7, 31), "July", False),
        ("Regional leagues, Fall", d(7, 25), d(10, 15), "Jul – Oct", False),
        ("Global Finals (FFWS)", d(11, 1), d(11, 30), "Nov", False),
    ]
    events = [
        "India",
        ("FFWS India Spring", "9 Jan – April 2027", "Starts in 18 cities", "₹2 crore, ₹70 lakh for the winner"),
        ("FFWS India Fall", "Usually Aug – Sep", "—", "2026 as FFMIC: 28 Aug – 27 Sep"),
        "International",
        ("Esports World Cup", "Usually mid July", "Riyadh", "Not confirmed. 2026: 15 – 18 Jul"),
        ("Global Finals (FFWS)", "Usually November", "—", "World championship. 2026: 6 – 28 Nov"),
    ]
    india = [
        ("City Qualifiers", "9 – 31 Jan", "Top 2 of each city go to the Play-ins"),
        ("In-game qualifier (FFC)", "14 Feb", "Top 40 squads go to the Play-ins"),
        ("Play-ins", "1 – 7 Mar", "84 teams, 42 go to the Group Stage"),
        ("Group Stage", "11 – 14 Mar", "48 teams, 24 go to the Knockout"),
        ("Knockout Phase 1", "19 – 21 Mar, 26 – 28 Mar", "Each group winner goes to the Grand Finals"),
        ("Knockout Phase 2", "2 – 4 Apr, 9 – 11 Apr", "Top 2 of each week go to the Grand Finals"),
        ("Last Chance", "April, date to be announced", "12 teams, top 6 go to the Grand Finals"),
        ("Grand Finals", "April, date to be announced", "12 teams, Champion Rush at 110 points"),
    ]
    cities = [
        ("Sat 9 Jan", "Kolkata, Ahmedabad"),
        ("Sun 10 Jan", "Chennai, Indore, Dehradun"),
        ("Sat 16 Jan", "Bengaluru, Noida"),
        ("Sun 17 Jan", "Bhubaneswar, Guwahati, Visakhapatnam"),
        ("Sat 23 Jan", "Jaipur, Ranchi"),
        ("Sun 24 Jan", "Lucknow, Mumbai"),
        ("Sat 30 Jan", "Chandigarh, Kochi"),
        ("Sun 31 Jan", "Patna, Hyderabad"),
    ]
    regions = [
        ("Southeast Asia", "24 Apr – 31 May", "14 Aug – 20 Sep", "Now 4 national leagues, 2 seasons each"),
        ("Brazil", "21 Mar – 31 May", "1 Aug – 11 Oct", "—"),
        ("Latin America", "4 Apr – 13 Jun", "31 Jul – 10 Oct", "—"),
        ("Middle East, N. Africa", "24 Apr – 24 May", "21 Aug – 19 Sep", "—"),
        ("Bangladesh", "30 Apr – 6 Jun", "6 Aug – 5 Sep", "—"),
        ("Pakistan", "17 Apr – 2 May", "28 Aug – 13 Sep", "—"),
        ("Nepal", "24 Apr – 24 May", "21 Aug – 13 Sep", "—"),
    ]
    build("free-fire", 2027, "The major tournaments held every year, in India and worldwide.", [
        *heading("The year at a glance"),
        Timeline(2027, rows),
        Spacer(1, 5),
        Legend("Dates announced", "Usual months, not announced yet"),
        *heading("Tournaments"),
        table(["Event", "When", "Where", "Good to know"], [122, 106, 104, 196], events),
        *heading("FFWS India 2027 Spring schedule"),
        table(["Stage", "Dates", "Teams"], [140, 152, 200], india),
        *note("Usual months come from past years and are not announced dates. — means not announced yet."),
        PageBreak(),
        *heading("City Qualifiers, January 2027"),
        table(["Date", "Cities"], [120, 372], cities),
        *heading("Regional leagues (FFWS)"),
        table(["Region", "2026 Spring", "2026 Fall", "2027"], [128, 104, 104, 192], regions),
        *note("Use the 2026 dates as a guide: the 2027 dates are not announced. In 2027 Indonesia, Thailand, Vietnam and Malaysia have their "
              "own leagues in place of the FFWS Southeast Asia league. Southeast Asia has 8 places at the Global Finals."),
        *heading("What the names mean"),
        table(["Short", "Full name"], [100, 392], [
            ("FFWS", "Free Fire World Series. Regional leagues in two seasons, then the Global Finals"),
            ("FFMIC", "Free Fire MAX India Cup. India’s league until 2026, now FFWS India"),
            ("Champion Rush", "After reaching a set number of points, the next Booyah wins the title"),
        ]),
        *note("Garena has not said yet which international events FFWS India leads to. Dates can change: "
              "check the organiser before you plan."),
        *note("<b>Sources:</b> Garena Free Fire India announcement (Outlook Respawn, TalkEsport, Sports Dunia), Garena, SEAGM News, Liquipedia, "
              "Esports World Cup site."),
    ])


if __name__ == "__main__":
    fonts = Path(sys.argv[1])
    pdfmetrics.registerFont(TTFont("Pop", fonts / "Poppins_400Regular.ttf"))
    pdfmetrics.registerFont(TTFont("Pop-B", fonts / "Poppins_700Bold.ttf"))
    pdfmetrics.registerFontFamily("Pop", normal="Pop", bold="Pop-B", italic="Pop", boldItalic="Pop-B")
    OUT.mkdir(parents=True, exist_ok=True)
    bgmi_2027()
    bgmi_2026()
    free_fire_2027()
