import { StatusBadgeComponent } from './status-badge.component';

describe('StatusBadgeComponent', () => {
  it('asigna el modificador correcto según el estado', () => {
    const component = new StatusBadgeComponent();

    component.status = 'AVAILABLE';
    expect(component.modifier()).toBe('available');

    component.status = 'IN_RECOVERY';
    expect(component.modifier()).toBe('in-recovery');

    component.status = 'RECOVERED';
    expect(component.modifier()).toBe('recovered');

    component.status = 'ARCHIVED';
    expect(component.modifier()).toBe('archived');
  });
});
