(function () {
    'use strict';
    document.body.insertAdjacentHTML('beforeend', `
<div id="timer-alert" role="status" hidden><strong>Time's up!</strong><button id="timer-alert-dismiss" type="button">Dismiss</button></div>
    <button id="slide-clock" type="button" aria-label="Open countdown timer and stopwatch" aria-haspopup="dialog" aria-controls="timer-dialog"><time id="current-time"></time></button>

    <dialog id="timer-dialog" aria-labelledby="timer-title">
        <header class="timer-header">
            <h2 id="timer-title">Time tools</h2>
            <button id="timer-close" type="button" aria-label="Close time tools">&times;</button>
        </header>
        <div class="timer-tabs" role="tablist" aria-label="Time tools">
            <button id="countdown-tab" type="button" role="tab" aria-selected="true" aria-controls="countdown-panel">Countdown</button>
            <button id="stopwatch-tab" type="button" role="tab" aria-selected="false" aria-controls="stopwatch-panel" tabindex="-1">Stopwatch</button>
        </div>
        <section id="countdown-panel" role="tabpanel" aria-labelledby="countdown-tab">
            <div id="countdown-display" class="timer-display" role="timer" aria-label="Time remaining">05:00</div>
            <div class="timer-duration">
                <label>Minutes <input id="timer-minutes" type="number" min="0" max="999" step="1" value="5" inputmode="numeric"></label>
                <label>Seconds <input id="timer-seconds" type="number" min="0" max="59" step="1" value="0" inputmode="numeric"></label>
            </div>
            <div class="timer-actions">
                <button id="countdown-toggle" class="timer-primary" type="button">Start</button>
                <button id="countdown-reset" type="button">Reset</button>
            </div>
            <p id="timer-status" role="status">Set a duration, then start.</p>
            <div class="timer-presets" role="group" aria-label="Choose a countdown duration, then click Start">
                <button type="button" data-countdown-minutes="1">1 min</button>
                <button type="button" data-countdown-minutes="2">2 min</button>
                <button type="button" data-countdown-minutes="5">5 min</button>
                <button type="button" data-countdown-minutes="10">10 min</button>
            </div>
        </section>
        <section id="stopwatch-panel" role="tabpanel" aria-labelledby="stopwatch-tab" hidden>
            <div id="stopwatch-display" class="timer-display" role="timer" aria-label="Elapsed time">00:00.0</div>
            <div class="timer-actions">
                <button id="stopwatch-toggle" class="timer-primary" type="button">Start</button>
                <button id="stopwatch-reset" type="button">Reset</button>
            </div>
            <p class="timer-hint">Keeps running when this panel is closed.</p>
        </section>
    </dialog>
    `);
    const clock = document.getElementById('current-time');
    const trigger = document.getElementById('slide-clock');
    const dialog = document.getElementById('timer-dialog');
    if (!clock || !trigger || !dialog) return;

    const get = id => document.getElementById(id);
    const minutes = get('timer-minutes');
    const seconds = get('timer-seconds');
    const status = get('timer-status');
    const countdownButton = get('countdown-toggle');
    const stopwatchButton = get('stopwatch-toggle');
    const tabs = [get('countdown-tab'), get('stopwatch-tab')];
    const presets = [...dialog.querySelectorAll('[data-countdown-minutes]')];
    let selectedPreset = null;
    const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', second: '2-digit' });
    let remaining = 300000;
    let deadline = null;
    let elapsed = 0;
    let startedAt = null;

    function format(ms, tenths = false) {
        const total = Math.floor(Math.max(0, ms) / (tenths ? 100 : 1000));
        const whole = tenths ? Math.floor(total / 10) : total;
        const hours = Math.floor(whole / 3600);
        const result = `${String(Math.floor(whole / 60) % 60).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
        return (hours ? `${hours}:` : '') + result + (tenths ? `.${total % 10}` : '');
    }

    function selectTab(index, focus = false) {
        tabs.forEach((tab, i) => {
            tab.setAttribute('aria-selected', String(i === index));
            tab.tabIndex = i === index ? 0 : -1;
            get(tab.getAttribute('aria-controls')).hidden = i !== index;
        });
        if (focus) tabs[index].focus();
    }

    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => selectTab(index));
        tab.addEventListener('keydown', event => {
            let next;
            if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') next = 1 - index;
            if (event.key === 'Home') next = 0;
            if (event.key === 'End') next = 1;
            if (next !== undefined) {
                event.preventDefault();
                selectTab(next, true);
            }
        });
    });

    trigger.addEventListener('click', () => {
        selectTab(0);
        dialog.showModal();
        tabs[0].focus();
    });
    get('timer-close').addEventListener('click', () => dialog.close());
    // Keep Reveal keyboard shortcuts from consuming input inside the dialog.
    dialog.addEventListener('keydown', event => event.stopPropagation());

    function readDuration() {
        for (const input of [minutes, seconds]) {
            if (!input.reportValidity()) return null;
        }
        return (Number(minutes.value) * 60 + Number(seconds.value)) * 1000;
    }

    function setInputsDisabled(disabled) {
        minutes.disabled = disabled;
        seconds.disabled = disabled;
    }

    function durationChanged() {
        const duration = readDuration();
        if (duration === null) return;
        remaining = duration;
        clearAlert();
        resetPresets();
        countdownButton.textContent = 'Start';
        status.textContent = 'Set a duration, then start.';
        render();
    }
    minutes.addEventListener('change', durationChanged);
    seconds.addEventListener('change', durationChanged);

    function clearAlert() {
        document.body.classList.remove('countdown-complete');
        get('timer-alert').hidden = true;
    }

    function resetPresets() {
        selectedPreset = null;
        presets.forEach(button => {
            button.textContent = `${button.dataset.countdownMinutes} min`;
            button.setAttribute('aria-pressed', 'false');
        });
    }
    get('timer-alert-dismiss').addEventListener('click', clearAlert);

    function startCountdown() {
        clearAlert();
        resetPresets();
        deadline = performance.now() + remaining;
        countdownButton.textContent = 'Pause';
        setInputsDisabled(true);
        status.textContent = 'Counting down. Keeps running when closed.';
    }

    presets.forEach(button => {
        button.addEventListener('click', () => {
            if (selectedPreset === button) {
                startCountdown();
                render();
                return;
            }
            deadline = null;
            setInputsDisabled(false);
            minutes.value = button.dataset.countdownMinutes;
            seconds.value = '0';
            durationChanged();
            selectedPreset = button;
            button.textContent = 'Start';
            button.setAttribute('aria-pressed', 'true');
            status.textContent = `${minutes.value} minute countdown ready. Click Start.`;
        });
    });

    countdownButton.addEventListener('click', () => {
        if (deadline !== null) {
            remaining = Math.max(0, deadline - performance.now());
            deadline = null;
            countdownButton.textContent = 'Resume';
            status.textContent = 'Paused.';
        } else {
            if (readDuration() === null) return;
            if (remaining <= 0) remaining = readDuration() ?? 0;
            if (remaining <= 0) {
                status.textContent = 'Enter a duration greater than zero.';
                return;
            }
            startCountdown();
        }
        render();
    });

    get('countdown-reset').addEventListener('click', () => {
        deadline = null;
        setInputsDisabled(false);
        durationChanged();
    });

    stopwatchButton.addEventListener('click', () => {
        if (startedAt === null) {
            startedAt = performance.now();
            stopwatchButton.textContent = 'Pause';
        } else {
            elapsed += performance.now() - startedAt;
            startedAt = null;
            stopwatchButton.textContent = 'Resume';
        }
        render();
    });
    get('stopwatch-reset').addEventListener('click', () => {
        elapsed = 0;
        startedAt = null;
        stopwatchButton.textContent = 'Start';
        render();
    });

    function render() {
        const now = new Date();
        clock.textContent = timeFormat.format(now);
        clock.dateTime = now.toISOString();
        const left = deadline === null ? remaining : Math.max(0, deadline - performance.now());
        if (deadline !== null && left === 0) {
            deadline = null;
            remaining = 0;
            countdownButton.textContent = 'Start';
            setInputsDisabled(false);
            status.textContent = "Time's up!";
            document.body.classList.add('countdown-complete');
            get('timer-alert').hidden = false;
        }
        get('countdown-display').textContent = format(Math.ceil(left / 1000) * 1000);
        get('countdown-display').classList.toggle('timer-finished', left === 0);
        get('stopwatch-display').textContent = format(elapsed + (startedAt === null ? 0 : performance.now() - startedAt), true);
    }
    render();
    window.setInterval(render, 100);
})();
