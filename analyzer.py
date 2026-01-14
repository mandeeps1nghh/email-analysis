import mailbox
import csv
import re
from datetime import datetime
from email.utils import parsedate_to_datetime
from bs4 import BeautifulSoup
from collections import defaultdict
import os

# ---------- CONFIG ----------

MBOX_PATH = "data/sample.mbox"
OUTPUT_MASTER = "output/emails_master.csv"
OUTPUT_SUMMARY = "output/quarterly_summary.csv"

POSITIVE_FILE = "keywords/positive.txt"
NEGATIVE_FILE = "keywords/negative.txt"

# ---------- HELPERS ----------

def load_keywords(path):
    keywords = []
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        for line in f:
            k = line.strip().lower()
            if k:
                keywords.append(k)
    return keywords


def clean_text(text):
    if not text:
        return ""
    soup = BeautifulSoup(text, "lxml")
    text = soup.get_text(separator=" ")
    text = re.sub(r"\s+", " ", text)
    return text.lower()

def extract_domain(addr):
    if not addr:
        return None

    addr = addr.lower()

    # Extract email inside <> if present
    if "<" in addr and ">" in addr:
        addr = addr.split("<")[-1].split(">")[0]

    if "@" not in addr:
        return None

    domain = addr.split("@")[-1]

    # Remove any trailing junk characters
    domain = re.sub(r"[^a-z0-9\.\-]", "", domain)

    return domain.strip()


def get_quarter(dt):
    return f"Q{((dt.month - 1) // 3) + 1}"

def classify_sentiment(text, pos_keywords, neg_keywords):
    score = 0
    hits = []

    for w in pos_keywords:
        if w in text:
            score += 1
            hits.append(w)

    for w in neg_keywords:
        if w in text:
            score -= 1
            hits.append(w)

    if score > 0:
        return "positive", hits
    elif score < 0:
        return "negative", hits
    else:
        return "neutral", hits

# ---------- MAIN ----------

def main():
    os.makedirs("output", exist_ok=True)

    positive_keywords = load_keywords(POSITIVE_FILE)
    negative_keywords = load_keywords(NEGATIVE_FILE)

    print(f"Loaded {len(positive_keywords)} positive keywords")
    print(f"Loaded {len(negative_keywords)} negative keywords")

    mbox = mailbox.mbox(MBOX_PATH)

    summary = defaultdict(lambda: {"positive": 0, "neutral": 0, "negative": 0, "total": 0})

    with open(OUTPUT_MASTER, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["email_id", "date", "year", "quarter", "domain", "subject", "sentiment", "keyword_hits"])

        for i, msg in enumerate(mbox):
            try:
                date_raw = msg.get("Date")
                if not date_raw:
                    continue

                dt = parsedate_to_datetime(date_raw)
                year = dt.year
                quarter = get_quarter(dt)

                sender = msg.get("From")
                domain = extract_domain(sender)
                if not domain:
                    continue

                subject = msg.get("Subject", "")

                body = ""
                if msg.is_multipart():
                    for part in msg.walk():
                        if part.get_content_type() == "text/plain":
                            body = part.get_payload(decode=True)
                            break
                else:
                    body = msg.get_payload(decode=True)

                if isinstance(body, bytes):
                    body = body.decode(errors="ignore")

                text = clean_text(body)
                sentiment, hits = classify_sentiment(
                    text, positive_keywords, negative_keywords
                )

                writer.writerow([
                    i,
                    dt.isoformat(),
                    year,
                    quarter,
                    domain,
                    subject,
                    sentiment,
                    "|".join(hits)
                ])

                key = (domain, year, quarter)
                summary[key][sentiment] += 1
                summary[key]["total"] += 1

            except Exception as e:
                print(f"Error processing email {i}: {e}")

    with open(OUTPUT_SUMMARY, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["domain", "year", "quarter", "positive", "neutral", "negative", "total"])

        for (domain, year, quarter), stats in summary.items():
            writer.writerow([
                domain,
                year,
                quarter,
                stats["positive"],
                stats["neutral"],
                stats["negative"],
                stats["total"]
            ])

    print("Done. CSVs generated in output/")

if __name__ == "__main__":
    main()
