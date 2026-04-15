document.addEventListener('DOMContentLoaded', () => {
    // Elements mapping
    const elements = {
        navItems: document.querySelectorAll('.nav-item[data-tab]'),
        mobileNavItems: document.querySelectorAll('.mobile-nav-item[data-tab]'),
        panels: document.querySelectorAll('.tab-content'),
        panelTitle: document.getElementById('panelTitle'),
        
        codeType: document.getElementById('codeType'),
        textContent: document.getElementById('textContent'),
        fgColor: document.getElementById('fgColor'),
        bgColor: document.getElementById('bgColor'),
        generateBtn: document.getElementById('generateBtn'),
        
        qrCanvas: document.getElementById('qrCanvas'),
        barcodeSvg: document.getElementById('barcodeSvg'),
        barcodeContainer: document.getElementById('barcodeContainer'),
        emptyStage: document.querySelector('.empty-stage'),
        exportActions: document.getElementById('exportActions'),
        
        csvInput: document.getElementById('csvInput'),
        dropZone: document.getElementById('dropZone'),
        fileInfo: document.getElementById('fileInfo'),
        fileNameDisplay: document.getElementById('fileName'),
        removeFileBtn: document.getElementById('removeFile'),
        
        bulkStatusArea: document.getElementById('bulkStatusArea'),
        progressBar: document.getElementById('progressBar'),
        processCount: document.getElementById('processCount'),
        downloadAllBtn: document.getElementById('downloadAllBtn'),
        bulkCodeType: document.getElementById('bulkCodeType'),
        bulkExportFormat: document.getElementById('bulkExportFormat'),
        
        downloadPng: document.getElementById('downloadPng'),
        downloadJpg: document.getElementById('downloadJpg'),
        downloadSvg: document.getElementById('downloadSvg'),
        downloadPdf: document.getElementById('downloadPdf'),
        
        themeToggle: document.getElementById('themeToggle'),
        mobileThemeToggle: document.getElementById('mobileThemeToggle'),
        errorLevel: document.getElementById('errorLevel'),
        logoInput: document.getElementById('logoInput'),
        logoDrop: document.getElementById('logoDrop'),
        historyList: document.getElementById('historyList'),
        clearHistoryBtn: document.getElementById('clearHistoryBtn')
    };

    let bulkData = [];
    let zipFile = null;
    let logoImage = null;
    let history = JSON.parse(localStorage.getItem('generator_history') || '[]');

    updateHistoryUI();

    // Theme Toggle
    function toggleTheme() {
        const currentTheme = document.body.getAttribute('data-theme');
        const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.body.setAttribute('data-theme', nextTheme);
        const icon = nextTheme === 'dark' ? 'dark_mode' : 'light_mode';
        elements.themeToggle.querySelector('span').textContent = icon;
        if(elements.mobileThemeToggle) {
            elements.mobileThemeToggle.querySelector('span').textContent = icon;
        }
    }

    elements.themeToggle.addEventListener('click', toggleTheme);
    if(elements.mobileThemeToggle) {
        elements.mobileThemeToggle.addEventListener('click', toggleTheme);
    }

    // Dashboard Navigation (Syncs Desktop & Mobile)
    const allNavButtons = document.querySelectorAll('.nav-item[data-tab]');
    allNavButtons.forEach(item => {
        item.addEventListener('click', () => {
            const tab = item.dataset.tab;
            
            // UI Update: Active class for both navs
            allNavButtons.forEach(btn => {
                btn.classList.toggle('active', btn.dataset.tab === tab);
            });
            
            elements.panelTitle.textContent = 
                tab === 'single' ? 'Single Generator' : 
                tab === 'bulk' ? 'Bulk Engine' : 'Generation History';

            // Show relevant panel
            elements.panels.forEach(p => p.classList.add('hidden'));
            document.getElementById(`${tab}-panel`).classList.remove('hidden');

            // Hide/Show generate button footer
            const footer = document.querySelector('.panel-footer');
            if (footer) footer.classList.toggle('hidden', tab === 'history');
        });
    });

    // Logo Logic
    elements.logoDrop.addEventListener('click', () => elements.logoInput.click());
    elements.logoInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.onload = () => {
                    logoImage = img;
                    elements.logoDrop.classList.add('has-image');
                    elements.logoDrop.querySelector('p').textContent = 'Logo Connected';
                };
                img.src = event.target.result;
            };
            reader.readAsDataURL(file);
        }
    });

    elements.codeType.addEventListener('change', () => {
        const isQR = elements.codeType.value === 'qr';
        document.getElementById('qrOptions').classList.toggle('hidden', !isQR);
    });

    // Single Generation
    elements.generateBtn.addEventListener('click', async () => {
        const activeTab = document.querySelector('.nav-item.active').dataset.tab;
        
        if (activeTab === 'single') {
            const content = elements.textContent.value.trim();
            if (!content) return alert('Enter content first');
            
            await generateSingle(content);
            addToHistory(content, elements.codeType.value);
        } else {
            if (bulkData.length === 0) return alert('Upload CSV first');
            processBulk();
        }
    });

    async function resetPreview() {
        elements.emptyStage.classList.remove('hidden');
        elements.qrCanvas.classList.add('hidden');
        elements.barcodeContainer.classList.add('hidden');
        elements.exportActions.classList.add('hidden');
    }

    async function generateSingle(content) {
        elements.emptyStage.classList.add('hidden');
        elements.qrCanvas.classList.add('hidden');
        elements.barcodeContainer.classList.add('hidden');
        elements.exportActions.classList.remove('hidden');

        const fg = elements.fgColor.value;
        const bg = elements.bgColor.value;
        const format = elements.codeType.value;

        if (format === 'qr') {
            elements.qrCanvas.classList.remove('hidden');
            await QRCode.toCanvas(elements.qrCanvas, content, {
                width: 600,
                margin: 2,
                errorCorrectionLevel: elements.errorLevel.value,
                color: { dark: fg, light: bg }
            });
            if (logoImage) drawLogoToCanvas(elements.qrCanvas, logoImage);
        } else {
            elements.barcodeContainer.classList.remove('hidden');
            try {
                JsBarcode(elements.barcodeSvg, content, {
                    format: format,
                    lineColor: fg,
                    background: bg,
                    width: 2,
                    height: 100,
                    displayValue: true
                });
            } catch (err) {
                alert('Invalid data for this barcode format');
            }
        }
    }

    function drawLogoToCanvas(canvas, logo) {
        const ctx = canvas.getContext('2d');
        const size = canvas.width / 5;
        const x = (canvas.width - size) / 2;
        const y = (canvas.height - size) / 2;
        ctx.fillStyle = elements.bgColor.value;
        ctx.fillRect(x - 5, y - 5, size + 10, size + 10);
        ctx.drawImage(logo, x, y, size, size);
    }

    // CSV Handling
    elements.dropZone.addEventListener('click', () => elements.csvInput.click());
    elements.csvInput.addEventListener('change', (e) => handleFile(e.target.files[0]));

    function handleFile(file) {
        if (!file) return;
        Papa.parse(file, {
            complete: (results) => {
                bulkData = results.data.flat().filter(item => item.trim() !== "");
                elements.fileNameDisplay.textContent = file.name;
                elements.fileInfo.classList.remove('hidden');
                elements.dropZone.classList.add('hidden');
            }
        });
    }

    elements.removeFileBtn.addEventListener('click', () => {
        bulkData = [];
        elements.fileInfo.classList.add('hidden');
        elements.dropZone.classList.remove('hidden');
    });

    // Bulk Processing
    async function processBulk() {
        elements.bulkStatusArea.classList.remove('hidden');
        elements.downloadAllBtn.disabled = true;
        
        const zip = new JSZip();
        const type = elements.bulkCodeType.value;
        const exportExt = elements.bulkExportFormat.value;
        const fg = elements.fgColor.value;
        const bg = elements.bgColor.value;

        for (let i = 0; i < bulkData.length; i++) {
            const content = bulkData[i];
            const name = `code_${i+1}`;

            if (type === 'qr') {
                if (exportExt === 'svg') {
                    const svgString = await new Promise(r => {
                        QRCode.toString(content, { type: 'svg', margin: 2, color: { dark: fg, light: bg } }, (err, str) => r(str));
                    });
                    zip.file(`${name}.svg`, svgString);
                } else {
                    const canvas = document.createElement('canvas');
                    await QRCode.toCanvas(canvas, content, { width: 1000, margin: 2, errorCorrectionLevel: elements.errorLevel.value, color: { dark: fg, light: bg } });
                    if (logoImage) drawLogoToCanvas(canvas, logoImage);
                    const format = exportExt === 'jpg' ? 'image/jpeg' : 'image/png';
                    const blob = await new Promise(r => canvas.toBlob(r, format, 1.0));
                    zip.file(`${name}.${exportExt}`, blob);
                }
            } else {
                if (exportExt === 'svg') {
                    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
                    try {
                        JsBarcode(svg, content, { format: type, lineColor: fg, background: bg });
                        zip.file(`${name}.svg`, new XMLSerializer().serializeToString(svg));
                    } catch(e) {}
                } else {
                    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
                    try {
                        JsBarcode(svg, content, { format: type, lineColor: fg, background: bg });
                        const canvas = await svgToCanvas(svg);
                        const format = exportExt === 'jpg' ? 'image/jpeg' : 'image/png';
                        const blob = await new Promise(r => canvas.toBlob(r, format, 1.0));
                        zip.file(`${name}.${exportExt}`, blob);
                    } catch(e) {}
                }
            }
            elements.progressBar.style.width = `${((i+1)/bulkData.length)*100}%`;
            elements.processCount.textContent = `${i+1} / ${bulkData.length}`;
        }

        zipFile = await zip.generateAsync({ type: "blob" });
        elements.downloadAllBtn.disabled = false;
    }

    elements.downloadAllBtn.addEventListener('click', () => saveAs(zipFile, "bulk_codes.zip"));

    // History
    function addToHistory(content, type) {
        const item = { content, type, date: new Date().toLocaleTimeString() };
        history = [item, ...history.slice(0, 9)];
        localStorage.setItem('generator_history', JSON.stringify(history));
        updateHistoryUI();
    }

    function updateHistoryUI() {
        elements.historyList.innerHTML = '';
        if (history.length === 0) {
            elements.historyList.innerHTML = '<p class="empty-text" style="text-align:center; padding: 2rem; color: #888;">No recent items</p>';
            if (elements.clearHistoryBtn) elements.clearHistoryBtn.classList.add('hidden');
            return;
        }
        if (elements.clearHistoryBtn) elements.clearHistoryBtn.classList.remove('hidden');
        
        history.forEach((item, index) => {
            const div = document.createElement('div');
            div.className = 'history-item';
            div.style.position = 'relative';
            div.innerHTML = `
                <div class="item-type"><span class="material-symbols-outlined">${item.type === 'qr'?'qr_code':'barcode'}</span></div>
                <div class="item-content" style="flex:1"><strong>${item.content}</strong><br><small>${item.date}</small></div>
                <button class="delete-history-item" data-index="${index}" style="background:transparent; border:none; color:#ff4d4d; cursor:pointer; padding:5px;">
                    <span class="material-symbols-outlined" style="font-size:18px">close</span>
                </button>
            `;
            
            // Re-load item on click
            div.addEventListener('click', (e) => {
                if(e.target.closest('.delete-history-item')) return;
                elements.textContent.value = item.content;
                elements.codeType.value = item.type;
                elements.codeType.dispatchEvent(new Event('change'));
                document.querySelector('.nav-item[data-tab="single"]').click();
                elements.generateBtn.click();
            });

            // Individual Delete
            div.querySelector('.delete-history-item').addEventListener('click', (e) => {
                e.stopPropagation();
                deleteHistoryItem(index);
            });

            elements.historyList.appendChild(div);
        });
    }

    function deleteHistoryItem(index) {
        history.splice(index, 1);
        localStorage.setItem('generator_history', JSON.stringify(history));
        updateHistoryUI();
    }

    elements.clearHistoryBtn.addEventListener('click', () => {
        if (confirm('Clear all generation history?')) {
            history = [];
            localStorage.setItem('generator_history', JSON.stringify(history));
            updateHistoryUI();
        }
    });



    elements.downloadPng.addEventListener('click', () => downloadImage('image/png', 'code.png'));
    elements.downloadJpg.addEventListener('click', () => downloadImage('image/jpeg', 'code.jpg'));

    async function downloadImage(format, fileName) {
        if (elements.codeType.value === 'qr') {
            const link = document.createElement('a');
            link.download = fileName;
            link.href = elements.qrCanvas.toDataURL(format, 1.0);
            link.click();
        } else {
            const canvas = await svgToCanvas(elements.barcodeSvg);
            const link = document.createElement('a');
            link.download = fileName;
            link.href = canvas.toDataURL(format, 1.0);
            link.click();
        }
    }

    elements.downloadSvg.addEventListener('click', () => {
        if (elements.codeType.value === 'qr') {
            QRCode.toString(elements.textContent.value, { 
                type: 'svg', 
                margin: 2, 
                color: { dark: elements.fgColor.value, light: elements.bgColor.value } 
            }, (err, str) => {
                saveAs(new Blob([str], {type: 'image/svg+xml'}), "code.svg");
            });
        } else {
            const svgData = new XMLSerializer().serializeToString(elements.barcodeSvg);
            saveAs(new Blob([svgData], {type: 'image/svg+xml'}), "code.svg");
        }
    });

    elements.downloadPdf.addEventListener('click', async () => {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF();
        
        let imgData;
        if (elements.codeType.value === 'qr') {
            imgData = elements.qrCanvas.toDataURL('image/png');
            pdf.addImage(imgData, 'PNG', 40, 40, 130, 130);
        } else {
            const canvas = await svgToCanvas(elements.barcodeSvg);
            imgData = canvas.toDataURL('image/png');
            pdf.addImage(imgData, 'PNG', 15, 40, 180, 80);
        }
        
        pdf.save("generated_code.pdf");
    });

    async function svgToCanvas(svgElement) {
        return new Promise((resolve) => {
            const svgData = new XMLSerializer().serializeToString(svgElement);
            const canvas = document.createElement("canvas");
            const img = new Image();
            img.onload = () => {
                canvas.width = img.width * 2;
                canvas.height = img.height * 2;
                const ctx = canvas.getContext("2d");
                ctx.fillStyle = elements.bgColor.value;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas);
            };
            img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
        });
    }
});
