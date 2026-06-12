document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
        const areaInput = document.getElementById('area-input');
    const bedroomsInput = document.getElementById('bedrooms-input');
    
    const predictionForm = document.getElementById('prediction-form');
    const submitBtn = document.getElementById('submit-btn');
    
    const resultPlaceholder = document.getElementById('result-placeholder');
    const resultContent = document.getElementById('result-content');
    const predictedPriceEl = document.getElementById('predicted-price');
    
    const detailAreaScaled = document.getElementById('detail-area-scaled');
    const detailBedroomsScaled = document.getElementById('detail-bedrooms-scaled');
    
    const modelStatusBadge = document.getElementById('model-status-badge');
    const maeValueEl = document.getElementById('mae-value');

    // Chart instance
    let datasetChart = null;
    let rawDataset = null;

    // ==========================================
    // Fetch Model Status & Training Data
    // ==========================================
    async function initApp() {
        try {
            // Check status
            const statusRes = await fetch('/api/status');
            const statusData = await statusRes.json();
            
            updateStatusUI(statusData.status, statusData.mae);

            // If training, poll status until ready
            if (statusData.status === 'training') {
                const interval = setInterval(async () => {
                    const pollRes = await fetch('/api/status');
                    const pollData = await pollRes.json();
                    updateStatusUI(pollData.status, pollData.mae);
                    if (pollData.status !== 'training') {
                        clearInterval(interval);
                        // Fetch dataset to draw graph
                        await loadDatasetAndDrawChart();
                    }
                }, 2000);
            } else {
                await loadDatasetAndDrawChart();
            }
        } catch (error) {
            console.error('Initialization error:', error);
            updateStatusUI('failed', null);
        }
    }

    function updateStatusUI(status, mae) {
        if (status === 'ready') {
            modelStatusBadge.className = 'badge badge-ready';
            modelStatusBadge.innerHTML = '<i class="fa-solid fa-circle-check"></i> Ready';
            submitBtn.disabled = false;
            if (mae !== null) {
                maeValueEl.textContent = `${mae.toFixed(4)} Lakhs`;
            }
        } else if (status.startsWith('failed')) {
            modelStatusBadge.className = 'badge badge-failed';
            modelStatusBadge.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> System Error';
            maeValueEl.textContent = 'Error';
            submitBtn.disabled = true;
        } else {
            // Training / Initializing
            modelStatusBadge.className = 'badge badge-loading';
            modelStatusBadge.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Quantum Training';
            maeValueEl.textContent = 'Training...';
            submitBtn.disabled = true;
        }
    }

    async function loadDatasetAndDrawChart() {
        try {
            const res = await fetch('/api/dataset');
            rawDataset = await res.json();
            drawChart(rawDataset);
        } catch (error) {
            console.error('Error loading dataset:', error);
        }
    }

    // ==========================================
    // Data Visualization (Chart.js)
    // ==========================================
    function drawChart(data) {
        const ctx = document.getElementById('datasetChart').getContext('2d');
        
        // Group raw data by Bedrooms for colored scatter plots
        const points2BHK = [];
        const points3BHK = [];
        const points4BHK = [];
        const points5BHK = [];
        
        for (let i = 0; i < data.area.length; i++) {
            const pt = { x: data.area[i], y: data.price[i], bedrooms: data.bedrooms[i] };
            if (pt.bedrooms === 2) points2BHK.push(pt);
            else if (pt.bedrooms === 3) points3BHK.push(pt);
            else if (pt.bedrooms === 4) points4BHK.push(pt);
            else if (pt.bedrooms === 5) points5BHK.push(pt);
        }

        datasetChart = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [
                    {
                        label: '2 BHK Houses',
                        data: points2BHK,
                        backgroundColor: '#3b82f6', // bright blue
                        borderColor: 'transparent',
                        pointRadius: 6,
                        pointHoverRadius: 8
                    },
                    {
                        label: '3 BHK Houses',
                        data: points3BHK,
                        backgroundColor: '#00f2fe', // teal-cyan
                        borderColor: 'transparent',
                        pointRadius: 7,
                        pointHoverRadius: 9
                    },
                    {
                        label: '4 BHK Houses',
                        data: points4BHK,
                        backgroundColor: '#a855f7', // purple
                        borderColor: 'transparent',
                        pointRadius: 8,
                        pointHoverRadius: 10
                    },
                    {
                        label: '5 BHK Houses',
                        data: points5BHK,
                        backgroundColor: '#ec4899', // pink
                        borderColor: 'transparent',
                        pointRadius: 9,
                        pointHoverRadius: 11
                    },
                    {
                        label: 'Estimated Valuation',
                        data: [],
                        backgroundColor: '#00ff88', // neon green glow
                        borderColor: '#ffffff',
                        borderWidth: 2,
                        pointRadius: 12,
                        pointHoverRadius: 14,
                        showLine: false,
                        shadowBlur: 15,
                        shadowColor: 'rgba(0, 255, 136, 0.8)'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: {
                            color: '#e5e7eb',
                            font: {
                                family: 'Plus Jakarta Sans',
                                size: 11
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `Area: ${context.parsed.x} sq ft, Price: ${context.parsed.y} Lakhs`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Area (sq ft)',
                            color: '#9ca3af',
                            font: {
                                family: 'Plus Jakarta Sans',
                                weight: 'bold'
                            }
                        },
                        grid: {
                            color: 'rgba(255, 255, 255, 0.05)'
                        },
                        ticks: {
                            color: '#9ca3af'
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Price (Lakhs)',
                            color: '#9ca3af',
                            font: {
                                family: 'Plus Jakarta Sans',
                                weight: 'bold'
                            }
                        },
                        grid: {
                            color: 'rgba(255, 255, 255, 0.05)'
                        },
                        ticks: {
                            color: '#9ca3af'
                        }
                    }
                }
            }
        });
    }

    // ==========================================
    // Prediction Form Submission
    // ==========================================
    predictionForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const areaVal = parseFloat(areaInput.value);
        const bedroomsVal = parseInt(bedroomsInput.value);
        
        // Show loading state
        submitBtn.disabled = true;
        const origContent = submitBtn.innerHTML;
        submitBtn.innerHTML = '<span class="btn-content"><i class="fa-solid fa-atom fa-spin"></i> Computing Hilbert Kernel...</span>';

        try {
            const res = await fetch('/api/predict', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    area: areaVal,
                    bedrooms: bedroomsVal
                })
            });

            if (!res.ok) {
                throw new Error('Prediction API failed');
            }

            const result = await res.json();
            displayResult(result);
        } catch (error) {
            console.error('Error predicting price:', error);
            alert('Failed to execute quantum inference. Please check if the backend is running.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = origContent;
        }
    });

    // ==========================================
    // Display Inference Results
    // ==========================================
    function displayResult(result) {
        resultPlaceholder.classList.add('hidden');
        resultContent.classList.remove('hidden');

        // Scale formulas to mirror MinMaxScaler (800-2700 for Area, 2-5 for Bedrooms)
        const areaScaledVal = (result.area - 800) / 1900;
        const bedroomsScaledVal = (result.bedrooms - 2) / 3;

        detailAreaScaled.textContent = areaScaledVal.toFixed(4);
        detailBedroomsScaled.textContent = bedroomsScaledVal.toFixed(4);

        // Count-up animation for price
        animateCountUp(predictedPriceEl, result.predicted_price);

        // Update predicted marker on chart
        if (datasetChart) {
            datasetChart.data.datasets[4].data = [{
                x: result.area,
                y: result.predicted_price
            }];
            datasetChart.update();
        }
    }

    function animateCountUp(element, endVal) {
        let startVal = 0;
        const duration = 1000; // 1 second
        const startTime = performance.now();

        function updateCount(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Easing function - easeOutQuad
            const easeProgress = progress * (2 - progress);
            const currentVal = startVal + (endVal - startVal) * easeProgress;
            
            element.textContent = currentVal.toFixed(2);

            if (progress < 1) {
                requestAnimationFrame(updateCount);
            } else {
                element.textContent = endVal.toFixed(2);
            }
        }
        
        requestAnimationFrame(updateCount);
    }

    // Initialize Application
    initApp();
});
