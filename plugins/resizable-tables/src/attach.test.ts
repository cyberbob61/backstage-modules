import { attach } from './attach';

const fire = (type: string, target: Element, x: number) => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, button: 0 });
  Object.assign(event, { pointerId: 1 });
  target.dispatchEvent(event);
};

describe('attach', () => {
  let detach: () => void;
  const sorted = jest.fn();

  beforeEach(() => {
    localStorage.clear();
    sorted.mockClear();
    document.body.innerHTML = '<div style="overflow-x:auto"><table><thead><tr><th>Name</th><th>Type</th></tr></thead></table></div><section data-no-resize><table><thead><tr><th>A</th></tr></thead></table></section>';
    Object.defineProperty(document.querySelector('div'), 'clientWidth', { value: 400 });
    document.querySelectorAll('div th').forEach((th, i) => {
      th.getBoundingClientRect = () => ({ left: i * 200, right: i * 200 + 200, width: 200, top: 0, bottom: 20 } as DOMRect);
      th.addEventListener('click', sorted);
    });
    detach = attach();
  });
  afterEach(() => detach());

  it('drags an edge without triggering the sort, and saves the result', () => {
    const th = document.querySelector('th')!;
    fire('pointerdown', th, 198);
    fire('pointermove', th, 258);
    expect(document.head.textContent).toContain('nth-child(1){width:260.00px');
    fire('pointerup', th, 258);
    fire('click', th, 258);
    expect(sorted).not.toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem('resizable-tables')!)['|Name|Type'].container).toBe(400);

    fire('dblclick', th, 198);
    expect(localStorage.getItem('resizable-tables')).toBe('{}');
  });

  it('leaves ordinary clicks and opted-out tables alone', () => {
    const th = document.querySelector('th')!;
    fire('pointerdown', th, 100);
    fire('click', th, 100);
    expect(sorted).toHaveBeenCalledTimes(1);
    expect(document.querySelector('section table')!.hasAttribute('data-rt')).toBe(false);
  });

  it('removes everything it added', () => {
    detach();
    expect(document.querySelector('.rt-panel, .rt-line, [data-rt]')).toBeNull();
  });
});
