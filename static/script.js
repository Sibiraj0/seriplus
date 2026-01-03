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

        // Show loading, hide results and placeholder
        loadingSection.classList.remove('hidden');
        resultsSection.classList.add('hidden');
        const placeholder = document.getElementById('resultsPlaceholder');
        if (placeholder) placeholder.style.display = 'none';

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

        const accordionContainer = document.getElementById('results-accordion');
        accordionContainer.innerHTML = '';

        // Define the content structure
        const sections = [
            {
                id: 'status',
                title: 'Health Status',
                icon: 'ph-heartbeat',
                iconClass: 'icon-status',
                content: data.status,
                isList: false
            },
            {
                id: 'disease',
                title: 'Disease Name',
                icon: 'ph-virus',
                iconClass: 'icon-disease',
                content: data.disease_name,
                isList: false
            },
            {
                id: 'explanation',
                title: 'Explanation',
                icon: 'ph-info',
                iconClass: 'icon-explanation',
                content: data.explanation,
                isList: false
            },
            {
                id: 'causes',
                title: 'Causes',
                icon: 'ph-warning-circle',
                iconClass: 'icon-causes',
                content: data.causes,
                isList: true
            },
            {
                id: 'prevention',
                title: 'Treatment & Prevention',
                icon: 'ph-shield-check',
                iconClass: 'icon-prevention',
                content: data.preventive_measures,
                isList: true
            },
            {
                id: 'practices',
                title: 'Sericulture Best Practices',
                icon: 'ph-plant',
                iconClass: 'icon-practices',
                content: data.farming_best_practices,
                isList: true
            }
        ];

        // Generate Accordions
        sections.forEach(section => {
            const item = createAccordionItem(section, languageSelect.value);
            accordionContainer.appendChild(item);
        });

        // Add special class for status result to color code it
        const statusItem = accordionContainer.children[0];
        if (data.status.toLowerCase().includes('healthy')) {
            statusItem.classList.add('status-healthy');
        } else {
            statusItem.classList.add('status-diseased');
        }

        // Auto-open the first one (Status)
        setTimeout(() => toggleAccordion(statusItem), 100);

        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    function createAccordionItem(section, language) {
        const item = document.createElement('div');
        item.className = 'accordion-item';

        // Header
        const header = document.createElement('div');
        header.className = 'accordion-header';
        header.onclick = () => toggleAccordion(item);

        const leftDiv = document.createElement('div');
        leftDiv.className = 'accordion-header-left';

        const iconDiv = document.createElement('div');
        iconDiv.className = `section-icon ${section.iconClass}`;
        iconDiv.innerHTML = `<i class="ph ${section.icon}"></i>`;

        const titleSpan = document.createElement('span');
        titleSpan.className = 'accordion-title';
        titleSpan.textContent = section.title;

        leftDiv.appendChild(iconDiv);
        leftDiv.appendChild(titleSpan);

        const arrowIcon = document.createElement('i');
        arrowIcon.className = 'ph ph-caret-down accordion-arrow';

        header.appendChild(leftDiv);
        header.appendChild(arrowIcon);

        // Content
        const contentDiv = document.createElement('div');
        contentDiv.className = 'accordion-content';

        const bodyDiv = document.createElement('div');
        bodyDiv.className = 'accordion-body';

        // Prepare text for speech
        let textToRead = "";
        let contentHtml = "";

        if (section.isList && Array.isArray(section.content)) {
            contentHtml = "<ul>";
            section.content.forEach(li => {
                contentHtml += `<li>${li}</li>`;
                textToRead += li + ". ";
            });
            contentHtml += "</ul>";
        } else {
            contentHtml = `<p>${section.content}</p>`;
            textToRead = section.content;
        }

        // Play Button
        const playBtnWrapper = document.createElement('div');
        playBtnWrapper.className = 'play-btn-wrapper';
        const playBtn = document.createElement('button');
        playBtn.className = 'play-action-btn';
        playBtn.innerHTML = '<i class="ph ph-speaker-high"></i> Listen';
        playBtn.onclick = (e) => {
            e.stopPropagation();
            speakText(textToRead, language);
        };
        playBtnWrapper.appendChild(playBtn);

        bodyDiv.appendChild(playBtnWrapper);
        bodyDiv.insertAdjacentHTML('beforeend', contentHtml);

        contentDiv.appendChild(bodyDiv);

        item.appendChild(header);
        item.appendChild(contentDiv);

        return item;
    }

    function toggleAccordion(item) {
        const isActive = item.classList.contains('active');
        const content = item.querySelector('.accordion-content');

        // Optional: Close others? Let's keep multiple open provided user asked for accessibility
        // But traditional accordion usually closes others. Let's toggle only current one for flexibility.

        if (!isActive) {
            item.classList.add('active');
            content.style.maxHeight = content.scrollHeight + 100 + "px"; // Extra buffer
        } else {
            item.classList.remove('active');
            content.style.maxHeight = null;
        }
    }

    function speakText(text, language) {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            const langMap = {
                'English': 'en-US',
                'Tamil': 'ta-IN',
                'Hindi': 'hi-IN',
                'Telugu': 'te-IN',
                'Kannada': 'kn-IN',
                'Malayalam': 'ml-IN'
            };
            utterance.lang = langMap[language] || 'en-US';
            utterance.rate = 0.9;
            window.speechSynthesis.speak(utterance);
        } else {
            alert("Text-to-Speech not supported.");
        }
    }

    function resetUI() {
        loadingSection.classList.add('hidden');
        dropArea.style.opacity = '1';
    }
});
