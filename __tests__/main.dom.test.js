const {
  openBookingModal,
  closeBookingModal,
  showBookingSuccess,
  selectVehicle,
  playAudio,
  stopAudio,
} = require('../main.js');

describe('DOM Flow Coverage - main.js', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('openBookingModal opens modal and preselects service', () => {
    document.body.innerHTML = `
      <div id="bookingModal" class="modal">
        <div class="modal-content">
          <input id="firstInput" type="text" />
        </div>
      </div>
      <form id="bookingForm">
        <select>
          <option value="">Select</option>
          <option value="exec">Executive Full Detail</option>
        </select>
      </form>
    `;

    const focusSpy = jest.spyOn(HTMLElement.prototype, 'focus').mockImplementation(() => undefined);

    openBookingModal('Executive Full Detail');

    const modal = document.getElementById('bookingModal');
    const selectedOption = document.querySelector('#bookingForm select').selectedOptions[0];

    expect(modal.classList.contains('active')).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');
    expect(selectedOption.textContent).toContain('Executive Full Detail');

    jest.advanceTimersByTime(110);
    expect(focusSpy).toHaveBeenCalled();
  });

  test('closeBookingModal clears active state and field errors', () => {
    document.body.innerHTML = `
      <div id="bookingModal" class="modal active">
        <div class="modal-content">
          <input id="fieldA" type="text" style="border-color: rgb(255, 82, 82);" />
          <div class="field-error">Bad input</div>
        </div>
      </div>
    `;

    closeBookingModal();

    const modal = document.getElementById('bookingModal');
    const fieldA = document.getElementById('fieldA');

    expect(modal.classList.contains('active')).toBe(false);
    expect(document.body.style.overflow).toBe('auto');
    expect(modal.querySelector('.field-error')).toBeNull();
    expect(fieldA.style.borderColor).toBe('');
  });

  test('showBookingSuccess renders success content', () => {
    document.body.innerHTML = `
      <div id="bookingModal" class="modal active">
        <div class="modal-content">Original content</div>
      </div>
    `;

    showBookingSuccess({
      name: 'Nazir',
      phone: '4127528684',
      email: 'nazir@example.com',
      vehicle: { year: '2020', make: 'Honda', model: 'Accord' },
    });

    const html = document.querySelector('#bookingModal .modal-content').innerHTML;
    expect(html).toContain('Booking Submitted!');
    expect(html).toContain('Nazir');
    expect(html).toContain('2020 Honda Accord');
  });

  test('selectVehicle updates pricing and reveals pricing section', () => {
    document.body.innerHTML = `
      <div class="quote-option" id="optA"></div>
      <div class="quote-option" id="optB"></div>
      <div id="essentialPrice"></div>
      <div id="executivePrice"></div>
      <div id="ceramicPrice"></div>
      <div id="priceDisplay" style="display:none"></div>
    `;

    const element = document.getElementById('optA');
    const priceDisplay = document.getElementById('priceDisplay');
    priceDisplay.scrollIntoView = jest.fn();

    selectVehicle(element, 'compact');

    expect(document.getElementById('essentialPrice').textContent).toBe('$65');
    expect(document.getElementById('executivePrice').textContent).toBe('$145');
    expect(document.getElementById('ceramicPrice').textContent).toBe('$585');
    expect(priceDisplay.style.display).toBe('block');

    jest.advanceTimersByTime(110);
    expect(priceDisplay.scrollIntoView).toHaveBeenCalled();
  });

  test('playAudio and stopAudio control the story audio element', async () => {
    document.body.innerHTML = `<audio id="storyAudio"></audio>`;

    const audio = document.getElementById('storyAudio');
    Object.defineProperty(audio, 'paused', { value: true, configurable: true });
    audio.play = jest.fn().mockResolvedValue(undefined);
    audio.pause = jest.fn();

    playAudio('https://example.com/test.mp3');
    await Promise.resolve();

    expect(audio.src).toContain('https://example.com/test.mp3');
    expect(audio.play).toHaveBeenCalled();

    stopAudio();

    expect(audio.pause).toHaveBeenCalled();
    expect(audio.currentTime).toBe(0);
  });
});
