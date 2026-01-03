document.addEventListener('DOMContentLoaded', () => {
    const dropArea = document.getElementById('drop-area');
    const fileElem = document.getElementById('fileElem');
    const fileNameDisplay = document.getElementById('fileName');
    const loadingSection = document.getElementById('loadingSection');
    const resultsSection = document.getElementById('resultsSection');
    const languageSelect = document.getElementById('languageSelect');

    // Local Model Setup
    const MODEL_URL = '/static/tm-my-image-model/model.json';
    const METADATA_URL = '/static/tm-my-image-model/metadata.json';
    let localModel = null;

    async function loadLocalModel() {
        try {
            localModel = await tmImage.load(MODEL_URL, METADATA_URL);
            console.log("Local model loaded successfully.");
        } catch (error) {
            console.error("Failed to load local model:", error);
        }
    }

    // Load model immediately
    loadLocalModel();

    // Prevent default drag behaviors
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropArea.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    // Highlight drop area when item is dragged over it
    ['dragenter', 'dragover'].forEach(eventName => {
        dropArea.addEventListener(eventName, highlight, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropArea.addEventListener(eventName, unhighlight, false);
    });

    function highlight(e) {
        dropArea.classList.add('dragover');
    }

    function unhighlight(e) {
        dropArea.classList.remove('dragover');
    }

    // Handle dropped files
    dropArea.addEventListener('drop', handleDrop, false);

    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFiles(files);
    }

    fileElem.addEventListener('change', function (e) {
        handleFiles(this.files);
    });

    function handleFiles(files) {
        if (files.length > 0) {
            const file = files[0];
            uploadFile(file);
            fileNameDisplay.textContent = `Selected: ${file.name}`;
        }
    }

    function uploadFile(file) {
        const url = '/analyze';
        const formData = new FormData();
        formData.append('image', file);
        formData.append('language', languageSelect.value);

        // Show loading, hide results
        loadingSection.classList.remove('hidden');
        resultsSection.classList.add('hidden');
        dropArea.style.opacity = '0.5';

        // Update loading text
        const loadingText = loadingSection.querySelector('p');
        loadingText.textContent = "Analyzing with Gemini AI...";

        fetch(url, {
            method: 'POST',
            body: formData
        })
            .then(async response => {
                if (response.ok) {
                    return response.json();
                } else {
                    // If 429 or 500, throw specific error to trigger fallback
                    if (response.status === 429 || response.status === 500) {
                        throw new Error('API_FAILURE');
                    }
                    const data = await response.json();
                    throw new Error(data.error || 'Server error');
                }
            })
            .then(data => {
                if (data.error) {
                    // Should be caught above, but just in case
                    throw new Error(data.error);
                } else {
                    displayResults(data);
                }
            })
            .catch(async error => {
                console.warn('API Error:', error);

                if (error.message === 'API_FAILURE' || error.message.includes('Quota') || error.message.includes('busy')) {
                    if (localModel) {
                        loadingText.textContent = "Gemini busy. Switching to Local Model...";
                        console.log("Switching to local model fallback...");
                        await runLocalAnalysis(file);
                    } else {
                        alert('Server is busy and local model is not ready. Please wait a moment.');
                        resetUI();
                    }
                } else {
                    alert('An error occurred: ' + error.message);
                    resetUI();
                }
            });
    }

    async function runLocalAnalysis(file) {
        try {
            // Create an HTML Image element
            const imageElement = new Image();
            imageElement.src = URL.createObjectURL(file);

            await new Promise((resolve) => {
                imageElement.onload = resolve;
            });

            // Predict
            const predictions = await localModel.predict(imageElement);
            predictions.sort((a, b) => b.probability - a.probability);
            const topPrediction = predictions[0];

            console.log("Local Prediction:", topPrediction);

            // Construct Result Object based on class
            const result = getFallbackContent(topPrediction.className, topPrediction.probability);
            displayResults(result);

        } catch (e) {
            console.error("Local analysis failed:", e);
            alert("Local analysis failed.");
            resetUI();
        }
    }

    function getFallbackContent(className, probability) {
        const isDiseased = className.toLowerCase().includes('diseased') && !className.toLowerCase().includes('undiseased');

        if (isDiseased) {
            return {
                status: "Diseased",
                disease_name: "Potential Infection Detected",
                explanation: "Our local AI model detected signs of disease (" + (probability * 100).toFixed(1) + "% confidence). Since the main server is busy, we cannot identify the exact disease, but immediate isolation is recommended.",
                causes: [
                    "Bacterial or viral infection",
                    "Poor hygiene in rearing house",
                    "Contaminated mulberry leaves"
                ],
                preventive_measures: [
                    "Isolate the infected silkworm immediately.",
                    "Disinfect the rearing tray with lime powder.",
                    "Ensure good ventilation and temperature control."
                ],
                farming_best_practices: [
                    "Regularly monitor for sluggish or discolored worms.",
                    "Maintain optimal humidity (70-80%) and temperature (25-27°C).",
                    "Feed high-quality, fresh mulberry leaves."
                ]
            };
        } else {
            return {
                status: "Healthy",
                disease_name: "None",
                explanation: "The silkworm appears healthy based on our local analysis (" + (probability * 100).toFixed(1) + "% confidence). Keep maintaining good rearing conditions.",
                causes: ["N/A"],
                preventive_measures: ["Continue regular feeding and hygiene maintenance."],
                farming_best_practices: [
                    "Ensure consistent feeding schedule.",
                    "Avoid overcrowding in trays.",
                    "Keep the rearing house clean and pest-free."
                ]
            };
        }
    }

    function displayResults(data) {
        // Hide loading
        loadingSection.classList.add('hidden');
        dropArea.style.opacity = '1';
        resultsSection.classList.remove('hidden');

        // Populate fields
        const statusElem = document.getElementById('res-status');
        const statusCard = document.getElementById('card-status');

        statusElem.textContent = data.status;

        // Reset classes
        statusCard.classList.remove('status-healthy', 'status-diseased');

        if (data.status.toLowerCase().includes('healthy')) {
            statusCard.classList.add('status-healthy');
        } else {
            statusCard.classList.add('status-diseased');
        }

        document.getElementById('res-disease').textContent = data.disease_name;
        document.getElementById('res-explanation').textContent = data.explanation;

        // Helper to populate lists
        const formatList = (items, elementId) => {
            const listElem = document.getElementById(elementId);
            listElem.innerHTML = '';
            if (Array.isArray(items)) {
                items.forEach(item => {
                    const li = document.createElement('li');
                    li.textContent = item;
                    listElem.appendChild(li);
                });
            } else {
                listElem.innerHTML = `<li>${items}</li>`;
            }
        };

        formatList(data.causes, 'res-causes');
        formatList(data.preventive_measures, 'res-prevention');
        formatList(data.farming_best_practices, 'res-practices');

        // Smooth scroll to results
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    function resetUI() {
        loadingSection.classList.add('hidden');
        dropArea.style.opacity = '1';
    }
});
