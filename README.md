# Email Sentiment Analyzer - Complete System

## Overview

A modern web-based email sentiment analysis tool that processes MBOX files and displays interactive results with filtering capabilities. The system integrates Python-based sentiment analysis with a beautiful dark-themed UI.

---

## Quick Start

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Start the Server

```bash
python server.py
```

The server will start on **http://localhost:5000**

### 3. Analyze Emails

1. Open **http://localhost:5000** in your browser
2. **Drag and drop** an MBOX file or **click to browse**
3. Click **"Analyze Emails"** button
4. View results and use filters to explore the data

---

## System Architecture

```mermaid
graph LR
    A[Web Browser] -->|Upload MBOX| B[Flask Server :5000]
    B -->|Process File| C[analyzer.py Logic]
    C -->|Load Keywords| D[keywords/*.txt]
    C -->|Parse Emails| E[MBOX File]
    C -->|Return JSON| B
    B -->|Display Results| A
```

---

## Features

### 🎨 Modern UI Design

- Dark theme with glassmorphism effects
- Gradient accents and smooth animations
- Responsive layout for all screen sizes
- Real-time loading indicators

### 📊 Results Dashboard

**Sentiment Overview Cards:**
- Positive, Neutral, and Negative email counts with percentages
- Updates dynamically based on active filters

**Interactive Filters:**
- **Sentiment buttons**: Filter by All, Positive, Neutral, or Negative
- **Domain dropdown**: Filter by sender domain
- **Year dropdown**: Filter by year
- **Quarter dropdown**: Filter by Q1-Q4
- **Reset button**: Clear all filters instantly

**Data Tables:**
1. **Quarterly Summary** - Aggregated stats by domain/year/quarter (updates with filters)
2. **Email Details** - Individual email records with keywords

### ⚡ Real Python Integration

- Uses your actual `analyzer.py` logic
- Loads keywords from `keywords/*.txt`
- Processes MBOX files with BeautifulSoup
- Returns real sentiment analysis results

---

## Project Structure

```
Email Analysis - Copy/
├── server.py              # Flask API server
├── analyzer.py            # Email analysis logic
├── keywords.py            # Keyword dataset downloader
├── samples.py             # AI email generator
├── requirements.txt       # Python dependencies
├── index.html            # Web interface
├── style.css             # Modern dark theme styling
├── script.js             # API integration & filters
├── keywords/
│   ├── positive.txt      # Positive sentiment keywords
│   └── negative.txt      # Negative sentiment keywords
├── data/
│   └── sample.mbox       # Sample email data
└── output/
    ├── emails_master.csv       # Detailed analysis (CLI mode)
    └── quarterly_summary.csv   # Aggregated stats (CLI mode)
```

---

## API Endpoint

**POST** `/api/analyze`
- Accepts: `multipart/form-data` with MBOX file
- Returns: JSON with `emails` and `summary` arrays

### Response Format

```json
{
  "success": true,
  "emails": [
    {
      "id": 0,
      "date": "2026-01-05T10:30:00",
      "year": 2026,
      "quarter": "Q1",
      "domain": "client.com",
      "subject": "Order confirmation",
      "sentiment": "positive",
      "keywords": "great|excellent"
    }
  ],
  "summary": [
    {
      "domain": "client.com",
      "year": 2026,
      "quarter": "Q1",
      "positive": 5,
      "neutral": 3,
      "negative": 2,
      "total": 10
    }
  ]
}
```

---

## Key Features Implemented

✅ **File Locking Fix** - Proper `mbox.close()` and garbage collection for Windows  
✅ **State Reset** - Clears previous results when new file is uploaded  
✅ **Real Data Integration** - Actual Python analysis (not mock data)  
✅ **Interactive Filters** - Filter by sentiment, domain, year, and quarter  
✅ **Dynamic Updates** - All tables and counts update based on active filters  
✅ **Error Handling** - User-friendly error messages

---

## Dependencies

**Python:**
- Flask 3.1.2
- Flask-CORS 6.0.2
- BeautifulSoup4
- lxml

**Frontend:**
- Vanilla JavaScript (no frameworks)
- Google Fonts (Inter)
- Modern CSS3

---

## Troubleshooting

### Server won't start
- Ensure port 5000 is not in use
- Check Python dependencies are installed: `pip install -r requirements.txt`

### Analysis fails
- Verify MBOX file format is valid
- Check keyword files exist in `keywords/` directory
- Review server console for error messages

### No results shown
- Check browser console for errors (F12)
- Ensure server is running on localhost:5000
- Verify MBOX file contains valid email data

### Filters not working
- Refresh the browser to load latest JavaScript
- Check browser console for errors

---

## Optional Enhancements

### Production Deployment

1. Use a production WSGI server (e.g., Gunicorn)
2. Add authentication if needed
3. Deploy to cloud (Heroku, AWS, etc.)

### Additional Features

- Export results to CSV/PDF
- Date range selection
- Custom keyword management
- Email preview modal
- Search functionality

---

## Summary

This email sentiment analyzer provides:
- ✅ MBOX file uploads via drag-and-drop or file browser
- ✅ Real-time Python sentiment analysis
- ✅ Beautiful, interactive results dashboard
- ✅ Comprehensive filtering by sentiment, domain, year, and quarter
- ✅ Dynamic updates across all visualizations
- ✅ Seamless Windows compatibility

The system is production-ready and fully functional!
