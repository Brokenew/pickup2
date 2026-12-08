document.addEventListener('DOMContentLoaded', () => {
    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const money = (n) => `$${n.toFixed(2)}`;

    document.documentElement.classList.add('js');

    /* ========================================================
       1. LABORATORIO — configuración (única fuente de verdad)
       ======================================================== */
    // rate = costo en pesos por cada 1% del ingrediente
    const ING = {
        cafe:    { label: 'Café',    min: 0,  max: 40, rate: 0.5 },
        leche:   { label: 'Leche',   min: 30, max: 75, rate: 0.1 },   // automática
        jarabe:  { label: 'Jarabe',  min: 0,  max: 20, rate: 0.4 },
        tapioca: { label: 'Tapioca', min: 0,  max: 15, rate: 0.8 },
        azucar:  { label: 'Azúcar',  min: 0,  max: 10, rate: 0.2 }
    };
    const FREE = ['cafe', 'jarabe', 'tapioca', 'azucar']; // los controla la persona; la leche se calcula
    const BASE_PRICE = 30;
    const MIN_PRICE = 55;           // nunca más barato que un Latte Clásico
    const DEFAULT_SYRUP = 8;        // % que se asigna al elegir un sabor
    const MILK_EXTRA = { Entera: 0, Deslactosada: 5, Almendra: 12, Avena: 12 };
    const SYRUP_EXTRA = { 'Sin sabor': 0, Vainilla: 10, Matcha: 15, Taro: 15, Pumpkin: 15, Caramelo: 10 };

    const PRESETS = {   // solo ingredientes libres; la leche completa el 100%
        mananero:   { cafe: 40, jarabe: 5,  tapioca: 5,  azucar: 5,  sabor: 'Vainilla',  temp: 'Caliente' },
        matcha:     { cafe: 0,  jarabe: 15, tapioca: 15, azucar: 10, sabor: 'Matcha',    temp: 'Fría' },
        dulce:      { cafe: 20, jarabe: 15, tapioca: 15, azucar: 5,  sabor: 'Caramelo',  temp: 'Fría' },
        sin_azucar: { cafe: 35, jarabe: 0,  tapioca: 5,  azucar: 0,  sabor: 'Sin sabor', temp: 'Caliente' }
    };

    const state = { cafe: 25, leche: 50, jarabe: 10, tapioca: 10, azucar: 5 };
    const selSyrup = $('#tipo-jarabe');
    const selMilk = $('#tipo-leche');
    const hintEl = $('#lab-hint');

    const maxOf = (id) => (id === 'jarabe' && selSyrup.value === 'Sin sabor') ? 0 : ING[id].max;
    const othersSum = (skip) => FREE.reduce((s, id) => id === skip ? s : s + state[id], 0);

    // Deja la receta válida: enteros, dentro de rango y leche entre su mín y máx.
    function normalize() {
        FREE.forEach(id => { state[id] = clamp(Math.round(state[id]), ING[id].min, maxOf(id)); });
        const milk = 100 - othersSum();
        if (milk > ING.leche.max) {
            let extra = milk - ING.leche.max;
            for (const id of FREE) {
                const add = Math.min(extra, maxOf(id) - state[id]);
                state[id] += add; extra -= add;
            }
        } else if (milk < ING.leche.min) {
            let lack = ING.leche.min - milk;
            for (const id of [...FREE].reverse()) {
                const cut = Math.min(lack, state[id] - ING[id].min);
                state[id] -= cut; lack -= cut;
            }
        }
        state.leche = 100 - othersSum();
    }

    // Mover un slider solo cambia ese ingrediente; la leche absorbe la diferencia.
    function onSlide(id, raw) {
        const rest = othersSum(id);
        const lo = Math.max(ING[id].min, 100 - ING.leche.max - rest);
        const hi = Math.min(maxOf(id), 100 - ING.leche.min - rest);
        const value = clamp(raw, lo, hi);
        let msg = '';
        if (raw > value) {
            msg = (100 - ING.leche.min - rest) < maxOf(id)
                ? `La leche no puede bajar de ${ING.leche.min}%.`
                : `Tope de ${ING[id].label.toLowerCase()}: ${maxOf(id)}%.`;
        } else if (raw < value) {
            msg = `La leche no puede pasar de ${ING.leche.max}%.`;
        }
        state[id] = value;
        state.leche = 100 - othersSum();
        render(msg);
    }

    function calcPrice() {
        const rows = [];
        const ingredients = BASE_PRICE + Object.keys(ING).reduce((s, id) => s + state[id] * ING[id].rate, 0);
        rows.push(['Base e ingredientes', ingredients]);
        const milkExtra = MILK_EXTRA[selMilk.value] || 0;
        if (milkExtra) rows.push([`Leche ${selMilk.value.toLowerCase()}`, milkExtra]);
        const syrupExtra = state.jarabe > 0 ? (SYRUP_EXTRA[selSyrup.value] || 0) : 0;
        if (syrupExtra) rows.push([`Jarabe de ${selSyrup.value.toLowerCase()}`, syrupExtra]);
        const subtotal = rows.reduce((s, r) => s + r[1], 0);
        if (subtotal < MIN_PRICE) rows.push(['Ajuste a precio mínimo', MIN_PRICE - subtotal]);
        return { rows, total: Math.round(Math.max(subtotal, MIN_PRICE)) };
    }

    const SYRUP_CLASS = { Vainilla: 'vainilla', Matcha: 'matcha', Taro: 'taro', Pumpkin: 'pumpkin', Caramelo: 'caramelo' };

    function render(hint = '') {
        Object.keys(ING).forEach(id => {
            const v = state[id];
            $(`#val-${id}`).textContent = `${v}%`;
            $(`#slider-${id}`).value = v;
            $(`#liq-${id}`).style.height = `${v}%`;
        });
        $('#slider-jarabe').disabled = maxOf('jarabe') === 0;
        $('#total-sum').textContent = `${Object.keys(ING).reduce((s, id) => s + state[id], 0)}%`;
        hintEl.textContent = hint;

        const liq = $('#liq-jarabe');
        liq.className = 'liquid liq-jarabe';
        if (SYRUP_CLASS[selSyrup.value]) liq.classList.add(`liq-jarabe-${SYRUP_CLASS[selSyrup.value]}`);

        const { rows, total } = calcPrice();
        $('#dynamic-price').textContent = money(total);
        $('#add-custom-to-cart').dataset.price = total;
        $('#price-breakdown').innerHTML = rows
            .map(([name, amount]) => `<li><span>${name}</span><span>${money(amount)}</span></li>`).join('');
    }

    // Configurar sliders y mostrar el rango permitido de cada uno
    FREE.concat('leche').forEach(id => {
        const slider = $(`#slider-${id}`);
        slider.min = ING[id].min; slider.max = ING[id].max; slider.step = 1;
        const hint = document.createElement('small');
        hint.className = 'range-hint';
        hint.textContent = id === 'leche'
            ? `Rango: ${ING[id].min}–${ING[id].max}% (completa el 100%)`
            : `Rango: ${ING[id].min}–${ING[id].max}%`;
        slider.insertAdjacentElement('afterend', hint);
        if (id !== 'leche') slider.addEventListener('input', e => onSlide(id, parseInt(e.target.value, 10)));
    });

    selMilk.addEventListener('change', () => render());
    selSyrup.addEventListener('change', () => {
        if (selSyrup.value !== 'Sin sabor' && state.jarabe === 0) {
            state.jarabe = clamp(DEFAULT_SYRUP, 0, 100 - ING.leche.min - othersSum('jarabe'));
        }
        normalize();
        render();
    });

    /* Temperatura e hielo */
    const iceControl = $('#ice-control');
    const iceLevels = ['Poco', 'Normal', 'Mucho'];
    $$('input[name="temperatura"]').forEach(radio => {
        radio.addEventListener('change', e => { iceControl.hidden = e.target.value !== 'Fría'; });
    });
    $('#slider-hielo').addEventListener('input', e => { $('#val-hielo').textContent = iceLevels[e.target.value]; });

    /* Presets */
    function applyPreset(key) {
        const p = PRESETS[key];
        if (!p) return;
        selSyrup.value = p.sabor;
        FREE.forEach(id => { state[id] = p[id]; });
        normalize();
        const radio = $(`input[name="temperatura"][value="${p.temp}"]`);
        radio.checked = true;
        radio.dispatchEvent(new Event('change'));
        render();
    }
    $$('.preset-chip').forEach(btn => btn.addEventListener('click', e => {
        e.preventDefault();
        $$('.preset-chip').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        applyPreset(btn.dataset.preset);
    }));

    normalize();
    render();

    /* ========================================================
       2. CARRITO Y CHECKOUT
       ======================================================== */
    const CART_KEY = 'pickupcoffee-cart';
    const cartModal = $('#cart-modal');
    const cartList = $('#cart-items-container');
    let cart = [];
    try {
        const saved = JSON.parse(localStorage.getItem(CART_KEY));
        if (Array.isArray(saved)) cart = saved.filter(i => i && typeof i.name === 'string' && Number.isFinite(i.price));
    } catch { /* sin datos guardados */ }

    const saveCart = () => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* modo privado */ } };

    function renderCart() {
        cartList.replaceChildren();
        if (cart.length === 0) {
            const p = document.createElement('p');
            p.className = 'empty-cart-msg';
            p.textContent = 'Tu carrito está vacío. ¡Elige del menú o arma tu bebida!';
            cartList.append(p);
        }
        cart.forEach((item, index) => {
            const row = document.createElement('div');
            row.className = 'cart-item';
            const info = document.createElement('div');
            const name = document.createElement('h4');
            name.style.margin = '0';
            name.textContent = item.name;
            const price = document.createElement('p');
            price.style.cssText = 'margin:0;font-size:0.85rem;font-weight:bold;color:var(--color-primary)';
            price.textContent = money(item.price);
            info.append(name, price);
            const remove = document.createElement('button');
            remove.className = 'remove-btn';
            remove.dataset.index = index;
            remove.setAttribute('aria-label', `Quitar ${item.name}`);
            remove.textContent = 'X';
            row.append(info, remove);
            cartList.append(row);
        });
        $('#btn-to-step-2').style.display = cart.length ? 'block' : 'none';
        $('#cart-counter').textContent = cart.length;
        $('#cart-total-price').textContent = money(cart.reduce((s, i) => s + i.price, 0));
        saveCart();
    }

    cartList.addEventListener('click', e => {
        const btn = e.target.closest('.remove-btn');
        if (!btn) return;
        cart.splice(Number(btn.dataset.index), 1);
        renderCart();
    });

    function goToStep(n) {
        $$('.checkout-step').forEach(s => s.classList.remove('active'));
        $(`#checkout-step-${n}`).classList.add('active');
    }
    function openCart() { cartModal.classList.add('active'); document.body.classList.add('modal-open'); goToStep(1); }
    function closeCart() { cartModal.classList.remove('active'); document.body.classList.remove('modal-open'); }

    $('#cart-open-btn').addEventListener('click', openCart);
    $$('.cart-close-btn').forEach(btn => btn.addEventListener('click', closeCart));
    cartModal.addEventListener('click', e => { if (e.target === cartModal) closeCart(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCart(); });
    $('#btn-to-step-2').addEventListener('click', () => goToStep(2));
    $('#btn-back-to-step-1').addEventListener('click', () => goToStep(1));

    function flashButton(btn, text, ms, originalText) {
        btn.textContent = text;
        setTimeout(() => { btn.textContent = originalText; }, ms);
    }

    $$('.add-to-cart-btn').forEach(btn => btn.addEventListener('click', () => {
        cart.push({ name: btn.dataset.name, price: parseFloat(btn.dataset.price) });
        renderCart();
        flashButton(btn, '¡Añadido!', 1000, btn.textContent);
    }));

    $('#add-custom-to-cart').addEventListener('click', e => {
        const btn = e.currentTarget;
        const temp = $('input[name="temperatura"]:checked').value;
        const parts = ['Fórmula Custom', temp];
        if (temp === 'Fría') parts.push(`hielo ${iceLevels[$('#slider-hielo').value].toLowerCase()}`);
        parts.push(selMilk.value);
        if (state.jarabe > 0) parts.push(`${selSyrup.value} ${state.jarabe}%`);
        parts.push(`${state.cafe}% café`);
        cart.push({ name: parts.join(' · '), price: Number(btn.dataset.price) });
        renderCart();
        flashButton(btn, '¡Receta en carrito!', 1500, 'Llevar al Carrito');
    });

    $('#btn-submit-order').addEventListener('click', () => {
        const nameInput = $('#order-user-name');
        const phoneInput = $('#order-user-phone');
        const error = $('#order-error');
        const missing = [nameInput, phoneInput].filter(i => !i.value.trim());
        [nameInput, phoneInput].forEach(i => i.classList.toggle('invalid', missing.includes(i)));
        error.hidden = missing.length === 0;
        if (missing.length) {
            error.textContent = 'Completa tu nombre y un teléfono o mesa para avisarte.';
            missing[0].focus();
            return;
        }
        $('#ticket-name').textContent = nameInput.value.trim();
        $('#ticket-drink').textContent = $('#order-drink-name').value.trim() || 'Bebida Especial';
        $('#ticket-folio').textContent = `PUC-${Math.floor(1000 + Math.random() * 9000)}`;
        cart = [];
        renderCart();
        goToStep(3);
    });

    /* ========================================================
       3. ANIMACIÓN DE SECCIONES AL HACER SCROLL
       ======================================================== */
    const reveals = $$('.section-reveal');
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(entries => entries.forEach(en => {
            if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); }
        }), { threshold: 0.1 });
        reveals.forEach(el => io.observe(el));
    } else {
        reveals.forEach(el => el.classList.add('visible'));
    }

    renderCart();
});
