// Timing is shared by the cut line, detached slice, deduction row and balance.
class RevenueComparison {
  constructor() {
    const chart = document.querySelector('.economics-chart');
    this.startAmount = Number(chart.dataset.revenue);
    this.height = Number(chart.dataset.height);
    this.base = Number(chart.dataset.base);
    this.money = new Intl.NumberFormat('ru-RU');
    this.millions = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2});
    this.lanes = [...chart.querySelectorAll('[data-lane]')].map(group => {
      const ledger = chart.querySelector('[data-ledger="'+group.dataset.lane+'"]');
      return {
        body: group.querySelector('.econ-body'),
        label: group.querySelector('.econ-number'),
        detail: ledger.querySelector('.econ-detail'),
        total: ledger.querySelector('.econ-total'),
        steps: [...group.querySelectorAll('.econ-event')].map((event, index) => ({
          amount: Number(event.dataset.amount),
          slice: event.querySelector('.econ-slice'),
          blade: event.querySelector('.econ-blade'),
          entry: ledger.querySelectorAll('.econ-entry')[index],
          event
        }))
      };
    });
    this.stepInterval = 1000;
    this.stepDuration = 800;
    // Follow the columns from left to right, with a pause after each subtotal.
    const lanePause = 450;
    let nextStart = 480;
    for (const lane of this.lanes) {
      lane.start = nextStart;
      this.duration = lane.start + (lane.steps.length - 1) * this.stepInterval + this.stepDuration;
      nextStart = this.duration + lanePause;
    }
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)');
    this.active = false;
    this.elapsed = 0;
    this.still = new URLSearchParams(location.search).get('motion') === 'static';
    this.reduced.addEventListener('change', () => this.sync());
    document.addEventListener('visibilitychange', () => this.sync());
    addEventListener('beforeprint', () => { this.printing = true; this.finish(); });
    addEventListener('afterprint', () => { this.printing = false; this.sync(); });
    this.finish();
  }

  render(time) {
    for (const lane of this.lanes) {
      let balance = this.startAmount;
      let solid = this.startAmount;
      let settledFees = 0;
      lane.steps.forEach((step, index) => {
        const elapsed = time - (lane.start + index * this.stepInterval);
        const cutDelay = 240;
        const progress = Math.max(0, Math.min(1, (elapsed - cutDelay) / (this.stepDuration - cutDelay)));
        const eased = progress * progress * (3 - 2 * progress);
        balance -= step.amount * eased;
        // Once the slice is opaque, its pixels replace the matching top of the bar.
        if (elapsed >= cutDelay) solid -= step.amount;
        if (progress === 1) settledFees += step.amount;
        const cutting = elapsed >= 0 && progress < 1;
        step.event.setAttribute('opacity', cutting ? 1 : 0);
        step.entry.style.opacity = elapsed < 0 ? '0' : String(cutting ? Math.min(1, elapsed / 160) : 0.74);
        if (lane.detail) lane.detail.style.opacity = step.entry.style.opacity;
        step.entry.classList.toggle('deducting', cutting);
        if (cutting) {
          const reveal = Math.min(1, elapsed / 150);
          step.blade.style.opacity = reveal * (1 - eased);
          step.slice.style.opacity = reveal * (1 - eased);
          step.slice.setAttribute('transform', 'translate(0 '+(-26 * eased)+')');
        }
      });
      const height = this.height * solid / this.startAmount;
      lane.body.setAttribute('y', this.base - height);
      lane.body.setAttribute('height', height);
      if (lane.total) lane.total.textContent = this.money.format(settledFees) + ' ₽';
      lane.label.textContent = this.millions.format(balance / 1_000_000);
    }
  }

  finish() {
    cancelAnimationFrame(this.frame);
    this.render(Infinity);
  }

  show(active) {
    if (active === this.active) return;
    this.active = active;
    this.elapsed = 0;
    if (active) this.sync();
    else this.finish();
  }

  sync() {
    cancelAnimationFrame(this.frame);
    if (!this.active || this.printing) return;
    if (this.still || this.reduced.matches) { this.finish(); return; }
    if (document.hidden) return;
    const start = performance.now() - this.elapsed;
    const tick = now => {
      this.elapsed = Math.min(this.duration, Math.max(0, now - start));
      this.render(this.elapsed);
      if (this.elapsed < this.duration) this.frame = requestAnimationFrame(tick);
    };
    tick(start + this.elapsed);
  }
}
