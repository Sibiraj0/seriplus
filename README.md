# SeriPlus - Advanced Silkworm Health Diagnostics

SeriPlus is an AI-powered web application designed to help sericulturists instantly detect diseases in silkworms. By analyzing images uploaded by farmers, it provides immediate health reports, identifies diseases, and suggests treatments and preventive measures.

## Features

-   **Instant Disease Detection**: Uses Google Gemini 2.0 Flash to analyze silkworm images.
-   **Multi-Language Support**: Supports English, Tamil, Hindi, Telugu, Kannada, and Malayalam.
-   **Detailed Health Reports**: Provides status, disease name, explanation, causes, treatments, and best practices.
-   **User-Friendly Interface**: Simple drag-and-drop upload designed for ease of use.

## Tech Stack

-   **Backend**: Python (Flask)
-   **AI Model**: Google Gemini 2.0 Flash (via `google-genai` SDK)
-   **Frontend**: HTML, CSS, JavaScript

## Setup Instructions

### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd <your-repo-folder>
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables
Create a file named `.env` in the root directory and add your Google API Key:
```
GOOGLE_API_KEY=your_actual_api_key_here
```
*(Note: Never upload your `.env` file to GitHub!)*

### 4. Run Locally
```bash
python app.py
```
Open your browser and navigate to `http://127.0.0.1:5000`.

## Deployment

This application is ready for deployment on platforms like Render or Heroku.
See [deployment_guide.md](deployment_guide.md) for step-by-step instructions.

## License
MIT License
