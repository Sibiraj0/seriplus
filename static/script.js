document.addEventListener('DOMContentLoaded', () => {
    const dropArea = document.getElementById('drop-area');
    const fileElem = document.getElementById('fileElem');
    const fileNameDisplay = document.getElementById('fileName');
    const loadingSection = document.getElementById('loadingSection');
    const resultsSection = document.getElementById('resultsSection');
    const languageSelect = document.getElementById('languageSelect');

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

        fetch(url, {
            method: 'POST',
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                alert('Error: ' + data.error);
                resetUI();
            } else {
                displayResults(data);
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('An error occurred during analysis.');
            resetUI();
        });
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
