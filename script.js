document.addEventListener('DOMContentLoaded', () => {
    
    /* ========================================================
       1. EL LABORATORIO: LÓGICA DE TOPES Y REPARTO
       ======================================================== */
    
    let state = {
        cafe: 25,
        leche: 50,
        jarabe: 10,
        tapioca: 10,
        azucar: 5
    };

    const limits = {
        cafe: { min: 0, max: 40 },
        leche: { min: 0, max: 80 },
        jarabe: { min: 0, max: 20 },
        tapioca: { min: 0, max: 15 },
        azucar: { min: 0, max: 10 }
    };

    const sliders = document.querySelectorAll('.pro-slider:not(.ice-slider)');
    
    function updatePercentages(changedId, newValue) {
        newValue = Math.max(limits[changedId].min, Math.min(newValue, limits[changedId].max));
        state[changedId] = newValue;

        let remainingToFill = 100 - newValue;
        let others = Object.keys(state).filter(id => id !== changedId);

        let needsRedistribution = true;
        
        while (needsRedistribution && others.length > 0) {
            let othersCurrentSum = others.reduce((sum, id) => sum + state[id], 0);
            let excess = 0;
            let nextOthers = [];

            if (othersCurrentSum === 0) {
                let split = remainingToFill / others.length;
                others.forEach(id => {
                    if (split > limits[id].max) {
                        state[id] = limits[id].max;
                        excess += (split - limits[id].max);
                    } else {
                        state[id] = split;
                        nextOthers.push(id);
                    }
                });
            } else {
                others.forEach(id => {
                    let portion = (state[id] / othersCurrentSum) * remainingToFill;
                    if (portion > limits[id].max) {
                        state[id] = limits[id].max;
                        excess += (portion - limits[id].max);
                    } else {
                        state[id] = portion;
                        nextOthers.push(id);
                    }
                });
            }

            if (excess > 0.01 && nextOthers.length > 0) {
                remainingToFill = excess;
                others = nextOthers;
            } else {
                needsRedistribution = false;
            }
        }
        
        updateUI();
    }

    function syncJarabeVisualColor() {
        const selectJarabe = document.getElementById('tipo-jarabe');
        const liqJarabe = document.getElementById('liq-jarabe');
        if (!selectJarabe || !liqJarabe) return;

        const flavor = selectJarabe.value;
        liqJarabe.className = 'liquid liq-jarabe';

        if (flavor === 'vainilla') liqJarabe.classList.add('liq-jarabe-vainilla');
        else if (flavor === 'matcha') liqJarabe.classList.add('liq-jarabe-matcha');
        else if (flavor === 'taro') liqJarabe.classList.add('liq-jarabe-taro');
        else if (flavor === 'caramelo') liqJarabe.classList.add('liq-jarabe-caramelo');
        else if (flavor === 'pumpkin') liqJarabe.classList.add('liq-jarabe-pumpkin');

        const opt = selectJarabe.options[selectJarabe.selectedIndex];
        if (opt && opt.dataset.color) {
            document.documentElement.style.setProperty('--syrup-color', opt.dataset.color);
        }
    }

    function updateUI() {
        let currentPrice = 50.00;
        
        const milkType = document.getElementById('tipo-leche').value;
        const syrupType = document.getElementById('tipo-jarabe').value;
        
        if (milkType === 'Deslactosada') currentPrice += 5;
        if (milkType === 'Almendra' || milkType === 'Avena') currentPrice += 12;
        
        if (syrupType === 'vainilla' || syrupType === 'caramelo') currentPrice += 10;
        if (syrupType === 'matcha' || syrupType === 'taro' || syrupType === 'pumpkin') currentPrice += 15;

        syncJarabeVisualColor();

        Object.keys(state).forEach(id => {
            const displayValue = Math.round(state[id]); 
            
            document.getElementById(`val-${id}`).textContent = `${displayValue}%`;
            
            const slider = document.getElementById(`slider-${id}`);
            if (slider) slider.value = displayValue;

            const liquid = document.getElementById(`liq-${id}`);
            if (liquid) liquid.style.height = `${displayValue}%`;

            if (id === 'tapioca' && displayValue > 5) currentPrice += (displayValue - 5) * 1.5;
        });

        document.getElementById('dynamic-price').textContent = `$${currentPrice.toFixed(2)}`;
        document.getElementById('add-custom-to-cart').dataset.price = currentPrice.toFixed(2);
    }

    sliders.forEach(slider => {
        slider.addEventListener('input', (e) => updatePercentages(e.target.dataset.id, parseFloat(e.target.value)));
    });

    document.getElementById('tipo-leche').addEventListener('change', updateUI);
    document.getElementById('tipo-jarabe').addEventListener('change', updateUI);

    const tempRadios = document.querySelectorAll('input[name="temperatura"]');
    const iceControl = document.getElementById('ice-control');
    const iceSlider = document.getElementById('slider-hielo');
    const valHielo = document.getElementById('val-hielo');
    const iceLevels = ["Poco", "Normal", "Mucho"];

    tempRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            if (e.target.value === 'Fría') {
                iceControl.style.display = 'block';
                iceControl.style.opacity = '0';
                setTimeout(() => { iceControl.style.opacity = '1'; }, 50);
            } else {
                iceControl.style.display = 'none';
            }
        });
    });

    iceSlider.addEventListener('input', (e) => {
        valHielo.textContent = iceLevels[e.target.value];
    });

    /* ========================================================
       1.5 PRESETS RÁPIDOS (RESPETANDO LÍMITES Y SUMANDO 100%)
       ======================================================== */
    const PRESETS_PICKUP = {
        mananero: {
            cafe: 40,
            leche: 45,
            jarabe: 5,
            tapioca: 5,
            azucar: 5,
            jarabeTipo: 'vainilla',
            temperatura: 'Caliente'
        },
        matcha: {
            cafe: 0,
            leche: 60,
            jarabe: 15,
            tapioca: 15,
            azucar: 10,
            jarabeTipo: 'matcha',
            temperatura: 'Fría'
        },
        dulce: {
            cafe: 20,
            leche: 45,
            jarabe: 15,
            tapioca: 15,
            azucar: 5,
            jarabeTipo: 'caramelo',
            temperatura: 'Fría'
        },
        sin_azucar: {
            cafe: 35,
            leche: 50,
            jarabe: 10,
            tapioca: 5,
            azucar: 0,
            jarabeTipo: 'sin_sabor',
            temperatura: 'Caliente'
        }
    };

    function aplicarPresetBebida(clavePreset) {
        const receta = PRESETS_PICKUP[clavePreset];
        if (!receta) return;

        const clampLim = (k, v) => Math.max(limits[k].min, Math.min(v, limits[k].max));

        state.cafe = clampLim('cafe', receta.cafe);
        state.leche = clampLim('leche', receta.leche);
        state.jarabe = clampLim('jarabe', receta.jarabe);
        state.tapioca = clampLim('tapioca', receta.tapioca);
        state.azucar = clampLim('azucar', receta.azucar);

        const keys = Object.keys(state);
        let suma = keys.reduce((acc, k) => acc + state[k], 0);
        if (suma !== 100 && suma > 0) {
            const factor = 100 / suma;
            keys.forEach((k) => {
                state[k] = clampLim(k, Math.round(state[k] * factor));
            });
            let diff = 100 - keys.reduce((acc, k) => acc + state[k], 0);
            if (diff !== 0) {
                const target = keys.find((k) => (state[k] + diff) <= limits[k].max && (state[k] + diff) >= limits[k].min);
                if (target) state[target] += diff;
            }
        }

        const selectJarabe = document.getElementById('tipo-jarabe');
        if (selectJarabe && receta.jarabeTipo) {
            selectJarabe.value = receta.jarabeTipo;
        }

        if (receta.temperatura) {
            const radioTemp = document.querySelector(`input[name="temperatura"][value="${receta.temperatura}"]`);
            if (radioTemp) {
                radioTemp.checked = true;
                radioTemp.dispatchEvent(new Event('change'));
            }
        }

        updateUI();
    }

    document.querySelectorAll('.preset-chip').forEach((boton) => {
        boton.addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('.preset-chip').forEach((b) => b.classList.remove('active'));
            boton.classList.add('active');
            aplicarPresetBebida(boton.dataset.preset);
        });
    });

    updateUI();

    /* ========================================================
       2. EL CARRITO, EL FLUJO DE PAGO Y TICKET CON QR
       ======================================================== */
    
    let cart = [];
    const cartModal = document.getElementById('cart-modal');
    
    document.getElementById('cart-open-btn').addEventListener('click', () => {
        cartModal.classList.add('active');
        goToStep(1);
    });
    
    document.querySelectorAll('.cart-close-btn').forEach(btn => {
        btn.addEventListener('click', () => cartModal.classList.remove('active'));
    });

    function renderCart() {
        const container = document.getElementById('cart-items-container');
        container.innerHTML = '';
        let total = 0;

        if (cart.length === 0) {
            container.innerHTML = '<p class="empty-cart-msg">Tu carrito está vacío. ¡Elige del menú o arma tu bebida!</p>';
            document.getElementById('btn-to-step-2').style.display = 'none';
        } else {
            document.getElementById('btn-to-step-2').style.display = 'block';
            cart.forEach((item, index) => {
                total += item.price;
                container.innerHTML += `
                    <div class="cart-item">
                        <div>
                            <h4 style="margin:0;">${item.name}</h4>
                            <p style="margin:0; font-size:0.85rem; font-weight:bold; color:var(--color-primary);">$${item.price.toFixed(2)}</p>
                        </div>
                        <button class="remove-btn" onclick="removeItem(${index})">X</button>
                    </div>`;
            });
        }
        document.getElementById('cart-counter').textContent = cart.length;
        document.getElementById('cart-total-price').textContent = `$${total.toFixed(2)}`;
    }

    window.removeItem = function(index) {
        cart.splice(index, 1);
        renderCart();
    };

    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            cart.push({ name: e.target.dataset.name, price: parseFloat(e.target.dataset.price) });
            renderCart();
            e.target.textContent = '¡Añadido!';
            setTimeout(() => { e.target.textContent = 'Agregar'; }, 1000);
        });
    });

    document.getElementById('add-custom-to-cart').addEventListener('click', (e) => {
        const price = parseFloat(e.target.dataset.price);
        const tempSelected = document.querySelector('input[name="temperatura"]:checked').value;
        const customName = `Fórmula Custom (${tempSelected}, ${Math.round(state.cafe)}% Café)`;
        
        cart.push({ name: customName, price: price });
        renderCart();
        
        const btn = e.target;
        btn.textContent = '¡Receta en carrito!';
        btn.style.background = 'var(--color-primary)';
        btn.style.color = '#fff';
        setTimeout(() => {
            btn.textContent = 'Llevar al Carrito';
            btn.style.background = '';
            btn.style.color = '';
        }, 1500);
    });

    function goToStep(stepNumber) {
        document.querySelectorAll('.checkout-step').forEach(step => step.classList.remove('active'));
        document.getElementById(`checkout-step-${stepNumber}`).classList.add('active');
    }

    document.getElementById('btn-to-step-2').addEventListener('click', () => goToStep(2));
    document.getElementById('btn-back-to-step-1').addEventListener('click', () => goToStep(1));

    function dibujarQRMatriz(canvas, texto) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const size = 21;
        const scale = Math.floor(canvas.width / size);
        const offset = Math.floor((canvas.width - size * scale) / 2);

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const grid = Array.from({ length: size }, () => Array(size).fill(false));
        const reserved = Array.from({ length: size }, () => Array(size).fill(false));

        const drawFinder = (r0, c0) => {
            for (let r = -1; r <= 7; r++) {
                for (let c = -1; c <= 7; c++) {
                    const rr = r0 + r;
                    const cc = c0 + c;
                    if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
                    reserved[rr][cc] = true;
                    const inOuter = r === 0 || r === 6 || c === 0 || c === 6;
                    const inInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
                    grid[rr][cc] = (r >= 0 && r <= 6 && c >= 0 && c <= 6) && (inOuter || inInner);
                }
            }
        };

        drawFinder(0, 0);
        drawFinder(0, size - 7);
        drawFinder(size - 7, 0);

        for (let i = 8; i < size - 8; i++) {
            grid[6][i] = i % 2 === 0;
            reserved[6][i] = true;
            grid[i][6] = i % 2 === 0;
            reserved[i][6] = true;
        }

        let seed = 0x811c9dc5;
        for (let i = 0; i < texto.length; i++) {
            seed ^= texto.charCodeAt(i);
            seed = Math.imul(seed, 0x01000193) >>> 0;
        }

        const nextBit = () => {
            seed ^= seed << 13;
            seed >>>= 0;
            seed ^= seed >>> 17;
            seed >>>= 0;
            seed ^= seed << 5;
            seed >>>= 0;
            return (seed & 1) === 1;
        };

        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                if (!reserved[r][c]) {
                    grid[r][c] = nextBit() !== ((r + c) % 3 === 0);
                }
            }
        }

        ctx.fillStyle = '#182217';
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                if (grid[r][c]) {
                    ctx.fillRect(offset + c * scale, offset + r * scale, scale, scale);
                }
            }
        }
    }

    function actualizarTicketConQR(drinkName, userName) {
        const folioNum = Math.floor(1000 + Math.random() * 9000);
        const folio = `PUC-${folioNum}`;

        const elFolio = document.getElementById('ticket-folio');
        const elBadge = document.getElementById('ticket-drink-badge');
        const elResumen = document.getElementById('ticket-formula-summary');
        const elCodigo = document.getElementById('ticket-barcode-text');
        const canvasQR = document.getElementById('ticket-qr-canvas');

        if (elFolio) elFolio.textContent = `#${folio}`;
        if (elBadge) elBadge.textContent = drinkName;
        if (elResumen) {
            elResumen.textContent = `Fórmula: ${Math.round(state.cafe)}% Café · ${Math.round(state.leche)}% Leche · ${Math.round(state.jarabe)}% Jarabe · ${Math.round(state.tapioca)}% Tapioca · ${Math.round(state.azucar)}% Azúcar`;
        }
        if (elCodigo) elCodigo.textContent = `${folio}-BUENAVISTA-UVM`;

        const payloadQR = `PICKUPCOFFEE|${folio}|${userName}|${drinkName}|C:${Math.round(state.cafe)}|L:${Math.round(state.leche)}|J:${Math.round(state.jarabe)}|T:${Math.round(state.tapioca)}|A:${Math.round(state.azucar)}`;
        dibujarQRMatriz(canvasQR, payloadQR);
    }

    document.getElementById('btn-submit-order').addEventListener('click', () => {
        const drinkName = document.getElementById('order-drink-name').value.trim() || "Bebida Especial";
        const userName = document.getElementById('order-user-name').value.trim() || "Cliente Estrella";
        
        document.getElementById('ticket-name').textContent = userName;
        document.getElementById('ticket-drink').textContent = drinkName;
        
        actualizarTicketConQR(drinkName, userName);

        cart = [];
        renderCart();
        goToStep(3);
    });

    const printBtn = document.getElementById('btn-print-ticket');
    if (printBtn) {
        printBtn.addEventListener('click', () => {
            window.print();
        });
    }

    const downloadBtn = document.getElementById('btn-download-ticket');
    if (downloadBtn) {
        downloadBtn.addEventListener('click', () => {
            const folio = document.getElementById('ticket-folio')?.textContent || '#PUC-0000';
            const cliente = document.getElementById('ticket-name')?.textContent || 'Cliente';
            const bebida = document.getElementById('ticket-drink-badge')?.textContent || 'Bebida';
            const resumen = document.getElementById('ticket-formula-summary')?.textContent || '';

            const content = [
                '====================================',
                '        PICK UP COFFEE · BUENAVISTA',
                '====================================',
                `Folio:   ${folio}`,
                `Cliente: ${cliente}`,
                `Bebida:  ${bebida}`,
                resumen,
                'Tiempo estimado: 15 minutos',
                '===================================='
            ].join('\n');

            const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `ticket-${folio.replace('#', '').toLowerCase()}.txt`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        });
    }

});