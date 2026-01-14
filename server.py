from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os
import csv
import tempfile
import shutil
from analyzer import load_keywords, clean_text, extract_domain, get_quarter, classify_sentiment
import mailbox
from email.utils import parsedate_to_datetime
from collections import defaultdict

app = Flask(__name__)
CORS(app)

# Paths
POSITIVE_FILE = "keywords/positive.txt"
NEGATIVE_FILE = "keywords/negative.txt"

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory('.', path)

@app.route('/api/analyze', methods=['POST'])
def analyze_emails():
    try:
        # Check if file was uploaded
        if 'file' not in request.files:
            return jsonify({'error': 'No file uploaded'}), 400
        
        file = request.files['file']
        
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if not file.filename.endswith('.mbox'):
            return jsonify({'error': 'Invalid file type. Please upload an MBOX file'}), 400
        
        # Save uploaded file temporarily
        temp_dir = tempfile.mkdtemp()
        temp_mbox_path = os.path.join(temp_dir, 'uploaded.mbox')
        file.save(temp_mbox_path)
        
        # Load keywords
        positive_keywords = load_keywords(POSITIVE_FILE)
        negative_keywords = load_keywords(NEGATIVE_FILE)
        
        # Process emails
        mbox = mailbox.mbox(temp_mbox_path)
        
        emails_data = []
        summary = defaultdict(lambda: {"positive": 0, "neutral": 0, "negative": 0, "total": 0})
        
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
                
                # Add to emails data
                emails_data.append({
                    "id": i,
                    "date": dt.isoformat(),
                    "year": year,
                    "quarter": quarter,
                    "domain": domain,
                    "subject": subject,
                    "sentiment": sentiment,
                    "keywords": "|".join(hits)
                })
                
                # Update summary
                key = (domain, year, quarter)
                summary[key][sentiment] += 1
                summary[key]["total"] += 1
                
            except Exception as e:
                print(f"Error processing email {i}: {e}")
                continue
        
        # IMPORTANT: Close the mbox file before cleanup
        mbox.close()
        
        # Force garbage collection to release file handles
        import gc
        gc.collect()
        
        # Convert summary to list
        summary_data = []
        for (domain, year, quarter), stats in summary.items():
            summary_data.append({
                "domain": domain,
                "year": year,
                "quarter": quarter,
                "positive": stats["positive"],
                "neutral": stats["neutral"],
                "negative": stats["negative"],
                "total": stats["total"]
            })
        
        # Sort summary by year and quarter
        summary_data.sort(key=lambda x: (x["year"], x["quarter"], x["domain"]), reverse=True)
        
        # Clean up temp files
        shutil.rmtree(temp_dir)
        
        return jsonify({
            "success": True,
            "emails": emails_data,
            "summary": summary_data
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print("Starting Email Sentiment Analyzer Server...")
    print("Open http://localhost:5000 in your browser")
    app.run(debug=True, port=5000)
