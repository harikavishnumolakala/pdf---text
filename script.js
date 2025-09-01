<script>
        // --- CONFIGURATION ---
        // PASTE YOUR N8N PRODUCTION WEBHOOK URL HERE
        const WEBHOOK_URL = 'https://metanovaai.app.n8n.cloud/webhook/pdf-processing'; // IMPORTANT: Replace this with your actual URL

        // --- DOM Elements ---
        const uploadContainer = document.getElementById('upload-container');
        const fileInput = document.getElementById('fileInput');
        const statusContainer = document.getElementById('status-container');
        const statusMessage = document.getElementById('status-message');
        const loader = document.getElementById('loader');
        const resultsContainer = document.getElementById('results-container');
        const resultsSummary = document.getElementById('results-summary');
        const resultsTableContainer = document.getElementById('results-table-container');

        let selectedFile = null;

        // --- Event Listeners ---
        uploadContainer.addEventListener('click', () => fileInput.click());

        // Handle file selection
        fileInput.addEventListener('change', (event) => {
            const file = event.target.files[0];
            if (file) {
                handleFile(file);
            }
        });

        // Handle drag and drop
        uploadContainer.addEventListener('dragover', (event) => {
            event.preventDefault();
            uploadContainer.classList.add('border-blue-500', 'bg-gray-50');
        });
        uploadContainer.addEventListener('dragleave', () => {
            uploadContainer.classList.remove('border-blue-500', 'bg-gray-50');
        });
        uploadContainer.addEventListener('drop', (event) => {
            event.preventDefault();
            uploadContainer.classList.remove('border-blue-500', 'bg-gray-50');
            const file = event.dataTransfer.files[0];
            if (file) {
                handleFile(file);
            }
        });
        
        // --- Core Functions ---
        
        function handleFile(file) {
            // Validate file type and size
            if (file.type !== 'application/pdf') {
                updateStatus('Error: Only PDF files are accepted.', 'error');
                return;
            }
            if (file.size > 10 * 1024 * 1024) { // 10MB limit
                updateStatus('Error: File is too large (max 10MB).', 'error');
                return;
            }
            
            selectedFile = file;
            updateStatus(`Selected: <strong>${file.name}</strong>. Ready to process.`, 'info');
            // Hide upload box and show status
            uploadContainer.classList.add('hidden');
            statusContainer.classList.remove('hidden');
            resultsContainer.classList.add('hidden'); // Hide previous results
            
            // Automatically start the upload process
            uploadAndProcessFile();
        }

        async function uploadAndProcessFile() {
            if (!selectedFile) return;

            loader.classList.remove('hidden');
            updateStatus('Uploading and analyzing your report...', 'info');

            const formData = new FormData();
            formData.append('data', selectedFile); // n8n expects the binary file under the 'data' key

            try {
                const response = await fetch(WEBHOOK_URL, {
                    method: 'POST',
                    body: formData,
                });

                if (!response.ok) {
                    const errorText = await response.text();
                    throw new Error(`Server error: ${response.status} - ${errorText}`);
                }

                const result = await response.json();
                
                if (result.success && result.data) {
                    updateStatus('Analysis complete!', 'success');
                    displayResults(result);
                } else {
                    throw new Error(result.message || 'Failed to process the PDF. No data was returned.');
                }

            } catch (error) {
                console.error('An error occurred:', error);
                updateStatus(`Analysis Failed: ${error.message}`, 'error');
                // Show the upload box again on error
                uploadContainer.classList.remove('hidden');

            } finally {
                loader.classList.add('hidden');
                // Clean up
                selectedFile = null;
                fileInput.value = '';
            }
        }

        function displayResults(result) {
            resultsContainer.classList.remove('hidden');

            // 1. Populate Summary
            resultsSummary.innerHTML = `
                <div>
                    <p class="text-sm text-gray-500">Lab Name</p>
                    <p class="font-semibold text-gray-800">${result.summary.lab_name || 'N/A'}</p>
                </div>
                <div>
                    <p class="text-sm text-gray-500">Report Date</p>
                    <p class="font-semibold text-gray-800">${result.summary.report_date || 'N/A'}</p>
                </div>
                <div>
                    <p class="text-sm text-gray-500">Parameters Found</p>
                    <p class="font-semibold text-gray-800">${result.summary.total_parameters_extracted}</p>
                </div>
            `;

            // 2. Create and Populate Table
            if (result.data.length > 0) {
                 const tableRows = result.data.map(param => `
                    <tr class="border-b hover:bg-gray-50">
                        <td class="p-3 font-medium text-gray-700">${param.parameter}</td>
                        <td class="p-3 text-gray-900 font-mono">${param.value}</td>
                        <td class="p-3 text-gray-600">${param.unit}</td>
                        <td class="p-3 text-gray-600">${(param.confidence * 100).toFixed(0)}%</td>
                    </tr>
                `).join('');

                resultsTableContainer.innerHTML = `
                    <div class="overflow-x-auto rounded-lg border">
                        <table class="min-w-full text-sm text-left">
                            <thead class="bg-gray-100 border-b">
                                <tr>
                                    <th class="p-3 font-semibold tracking-wider">Parameter</th>
                                    <th class="p-3 font-semibold tracking-wider">Value</th>
                                    <th class="p-3 font-semibold tracking-wider">Unit</th>
                                    <th class="p-3 font-semibold tracking-wider">Confidence</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${tableRows}
                            </tbody>
                        </table>
                    </div>
                `;
            } else {
                 resultsTableContainer.innerHTML = `<p class="text-center text-gray-500">No specific health parameters could be extracted.</p>`;
            }

            // Finally, show the upload box again so the user can upload another file
            uploadContainer.classList.remove('hidden');
        }

        function updateStatus(message, type) {
            statusContainer.classList.remove('hidden');
            statusMessage.innerHTML = message;
            
            // Reset classes
            statusMessage.classList.remove('bg-green-100', 'text-green-800', 'bg-red-100', 'text-red-800', 'bg-blue-100', 'text-blue-800');

            if (type === 'success') {
                statusMessage.classList.add('bg-green-100', 'text-green-800');
            } else if (type === 'error') {
                statusMessage.classList.add('bg-red-100', 'text-red-800');
            } else { // info
                statusMessage.classList.add('bg-blue-100', 'text-blue-800');
            }
        }
    </script>

</body>
</html>

