import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    service = new ToastService();
  });

  it('añade un toast de éxito', () => {
    service.success('Hecho');
    const toasts = service.toasts();
    expect(toasts.length).toBe(1);
    expect(toasts[0].type).toBe('success');
    expect(toasts[0].message).toBe('Hecho');
  });

  it('descarta un toast por id', () => {
    service.error('Error');
    const id = service.toasts()[0].id;
    service.dismiss(id);
    expect(service.toasts().length).toBe(0);
  });

  it('genera identificadores únicos', () => {
    service.info('A');
    service.info('B');
    const [a, b] = service.toasts();
    expect(a.id).not.toBe(b.id);
  });
});
