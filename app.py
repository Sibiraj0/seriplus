import os
import io
import json
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from google import genai
from google.genai import types
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception, RetryError

# Load environment variables
load_dotenv()

app = Flask(__name__)

# Configure Google Gemini
GENAI_API_KEY = os.getenv("GOOGLE_API_KEY")
if not GENAI_API_KEY:
    print("Warning: GOOGLE_API_KEY not found in .env file.")

client = genai.Client(api_key=GENAI_API_KEY)

def is_retryable_error(exception):
    """
    Check if the exception is retryable.
    We want to avoid retrying on Quota Exceeded (429) errors to fail fast
    and give immediate feedback to the user.
    """
    error_msg = str(exception).lower()
    if "429" in error_msg or "quota" in error_msg or "resource exhausted" in error_msg:
        return False
    return True

@retry(
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=1, min=4, max=10),
    retry=retry_if_exception(is_retryable_error)
)
def generate_with_retry(image_bytes, mime_type, prompt):
    return client.models.generate_content(
        model="gemini-flash-latest",
        contents=[
            types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
            types.Part.from_text(text=prompt)
        ],
        config=types.GenerateContentConfig(
            temperature=0.4,
            top_p=0.95,
            top_k=40,
            max_output_tokens=8192,
            response_mime_type="application/json"
        )
    )


@app.route('/')
def index():
    return render_template('index.html')

@app.route('/analyze', methods=['POST'])
def analyze():
    if 'image' not in request.files:
        return jsonify({'error': 'No image uploaded'}), 400
    
    file = request.files['image']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    language = request.form.get('language', 'English')
    
    try:
        # Read the image file
        image_bytes = file.read()
        
        # Prepare the prompt
        prompt = f"""
        Analyze this image related to Sericulture. It could be any of the following stages: 
        1. Egg Stage
        2. Larval (Caterpillar/Silkworm) Stage
        3. Pupal (Cocoon) Stage
        4. Adult Moth Stage

        Provide a health and status report in {language}.
        
        Return the response strictly as a JSON object with the following keys:
        1. "status": "Diseased", "Healthy", or "Stage Identified" (if just identifying the stage).
        2. "disease_name": Name of the disease (or "None" if healthy).
        3. "explanation": Identified stage and a short, simple explanation of its condition (farmer-friendly).
        4. "causes": A list of causes for any issues found (or empty if healthy).
        5. "preventive_measures": A list of preventive measures and treatments (or specific care tips for this stage).
        6. "farming_best_practices": A list of best practices for this specific stage.
        
        If the image is not relevant to sericulture (none of the above stages), set "status" to "Unknown" and explain that the image is not recognized.
        Ensure the language used for the values is strictly {language}.
        """
        
        # content = [prompt, {"mime_type": file.content_type, "data": image_bytes}]
        # Gemini expects parts for mixed content
        
        response = generate_with_retry(image_bytes, file.content_type, prompt)
        
        result = json.loads(response.text)
        return jsonify(result)

    except RetryError as e:
        # Tenacity raised this because retries were exhausted.
        # Check the underlying exception.
        original_exception = e.last_attempt.exception()
        error_msg = str(original_exception)
        
        if "429" in error_msg or "quota" in error_msg.lower() or "Resource exhausted" in error_msg:
             return jsonify({
                'error': 'Server is busy (Quota Exceeded). We tried 3 times but failed. Please try again in a minute.',
                'details': error_msg
            }), 429
        
        return jsonify({'error': f'Analysis failed after retries: {error_msg}'}), 500

    except Exception as e:
        error_msg = str(e)
        if "429" in error_msg or "quota" in error_msg.lower():
            return jsonify({
                'error': 'Server is busy (Quota Exceeded). Please try again in a minute.',
                'details': error_msg
            }), 429
        
        print(f"Error analyzing image: {e}")
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
