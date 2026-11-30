import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';

import { ItemService } from '../../core/services/item.service';
import { CatalogService } from '../../core/services/catalog.service';
import { ToastService } from '../../core/services/toast.service';
import { ItemDetail, ItemFormData, ItemImage, ItemType } from '../../core/models/item.model';
import { CatalogOption } from '../../core/models/common.model';
import { CitySuggestion, LatLng, ReverseResult } from '../../core/models/geo.model';
import { apiErrorMessage } from '../../core/utils/api-error';
import { SpinnerComponent } from '../../shared/spinner/spinner.component';
import { LocationPickerComponent } from '../../shared/location-picker/location-picker.component';
import { AutocompleteComponent } from '../../shared/autocomplete/autocomplete.component';
import { GeocodingService } from '../../core/services/geocoding.service';

interface Preview {
  file: File;
  url: string;
}

@Component({
  selector: 'app-item-form',
  standalone: true,
  imports: [
    ReactiveFormsModule, RouterLink, SpinnerComponent,
    LocationPickerComponent, AutocompleteComponent
  ],
  templateUrl: './item-form.component.html',
  styleUrl: './item-form.component.scss'
})
export class ItemFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly itemService = inject(ItemService);
  private readonly catalogService = inject(CatalogService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly citySearch = inject(GeocodingService).cityOptions;

  readonly categories = toSignal(this.catalogService.getCategories(), { initialValue: [] as CatalogOption[] });

  readonly editId = signal<number | null>(null);
  /** Objeto encontrado o perdido. Se elige al crear y no se puede cambiar después. */
  readonly type = signal<ItemType>('FOUND');
  readonly isLost = computed(() => this.type() === 'LOST');
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly maxImages = 6;

  readonly previews = signal<Preview[]>([]);
  readonly existingImages = signal<ItemImage[]>([]);

  // Ubicación en el mapa
  readonly latitude = signal<number | null>(null);
  readonly longitude = signal<number | null>(null);
  readonly flyTo = signal<LatLng | null>(null);
  readonly locationTouched = signal(false);

  readonly today = new Date().toISOString().slice(0, 10);

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    category: ['', [Validators.required]],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(4000)]],
    locationText: ['', [Validators.required, Validators.maxLength(200)]],
    city: ['', [Validators.required, Validators.maxLength(100)]],
    province: ['', [Validators.required, Validators.maxLength(100)]],
    foundDate: ['', [Validators.required]]
  });

  ngOnInit(): void {
    if (this.route.snapshot.queryParamMap.get('type') === 'LOST') {
      this.type.set('LOST');
    }
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.editId.set(Number(idParam));
      this.loadItem(Number(idParam));
    }
  }

  get isEdit(): boolean {
    return this.editId() !== null;
  }

  private loadItem(id: number): void {
    this.loading.set(true);
    this.itemService.getById(id).subscribe({
      next: (item: ItemDetail) => {
        this.type.set(item.type);
        this.form.patchValue({
          title: item.title,
          category: item.category,
          description: item.description,
          locationText: item.locationText,
          city: item.city,
          province: item.province,
          foundDate: item.foundDate
        });
        this.existingImages.set(item.images);
        if (item.latitude != null && item.longitude != null) {
          this.latitude.set(item.latitude);
          this.longitude.set(item.longitude);
          this.flyTo.set({ lat: item.latitude, lng: item.longitude });
          this.locationTouched.set(true);
        }
        this.loading.set(false);
      },
      error: () => {
        this.toast.error('No se pudo cargar la publicación.');
        this.router.navigate(['/profile']);
      }
    });
  }

  invalid(control: string): boolean {
    const c = this.form.get(control);
    return !!c && c.invalid && (c.dirty || c.touched);
  }

  // ----------------------------------------------------- Ubicación / mapa
  onCitySelected(city: CitySuggestion): void {
    this.form.patchValue({
      city: city.name,
      province: city.province ?? this.form.controls.province.value
    });
    this.latitude.set(city.lat);
    this.longitude.set(city.lon);
    this.locationTouched.set(true);
    this.flyTo.set({ lat: city.lat, lng: city.lon });
  }

  onMapLocation(point: LatLng): void {
    this.latitude.set(point.lat);
    this.longitude.set(point.lng);
    this.locationTouched.set(true);
  }

  onMapReverse(result: ReverseResult): void {
    if (result.city) {
      this.form.controls.city.setValue(result.city);
    }
    if (result.province) {
      this.form.controls.province.setValue(result.province);
    }
  }

  get locationMissing(): boolean {
    return this.locationTouched() && (this.latitude() === null || this.longitude() === null);
  }

  // ----------------------------------------------------- Imágenes (crear)
  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;
    const available = this.maxImages - this.previews().length - this.existingImages().length;
    const files = Array.from(input.files)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, Math.max(0, available));

    const newPreviews = files.map((file) => ({ file, url: URL.createObjectURL(file) }));
    this.previews.update((list) => [...list, ...newPreviews]);
    input.value = '';
  }

  removePreview(index: number): void {
    this.previews.update((list) => {
      const target = list[index];
      if (target) URL.revokeObjectURL(target.url);
      return list.filter((_, i) => i !== index);
    });
  }

  // ----------------------------------------------------- Imágenes (editar)
  addImagesToExisting(event: Event): void {
    const input = event.target as HTMLInputElement;
    const id = this.editId();
    if (!input.files || !id) return;
    const files = Array.from(input.files).filter((f) => f.type.startsWith('image/'));
    input.value = '';
    if (files.length === 0) return;

    this.itemService.addImages(id, files).subscribe({
      next: (item) => {
        this.existingImages.set(item.images);
        this.toast.success('Imágenes añadidas.');
      },
      error: (err) => this.toast.error(apiErrorMessage(err, 'No se pudieron añadir las imágenes'))
    });
  }

  deleteExistingImage(imageId: number): void {
    const id = this.editId();
    if (!id) return;
    this.itemService.deleteImage(id, imageId).subscribe({
      next: (item) => {
        this.existingImages.set(item.images);
        this.toast.success('Imagen eliminada.');
      },
      error: (err) => this.toast.error(apiErrorMessage(err, 'No se pudo eliminar la imagen'))
    });
  }

  // ----------------------------------------------------- Envío
  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('Revisa los campos marcados.');
      return;
    }

    // Quien encuentra algo puede fotografiarlo; quien lo ha perdido puede no tener foto.
    if (!this.isEdit && !this.isLost() && this.previews().length === 0) {
      this.toast.error('Debes subir al menos una fotografía del objeto.');
      return;
    }

    if (this.latitude() === null || this.longitude() === null) {
      this.locationTouched.set(true);
      this.toast.error(this.isLost()
        ? 'Marca en el mapa la zona donde perdiste el objeto.'
        : 'Marca en el mapa el lugar donde encontraste el objeto.');
      return;
    }

    this.saving.set(true);
    const data: ItemFormData = {
      ...this.form.getRawValue(),
      latitude: this.latitude(),
      longitude: this.longitude()
    };

    if (this.isEdit) {
      this.itemService.update(this.editId()!, data).subscribe({
        next: (item) => {
          this.saving.set(false);
          this.toast.success('Publicación actualizada.');
          this.router.navigate(['/items', item.id]);
        },
        error: (err) => {
          this.saving.set(false);
          this.toast.error(apiErrorMessage(err, 'No se pudo guardar'));
        }
      });
    } else {
      this.itemService.create({ ...data, type: this.type() }, this.previews().map((p) => p.file)).subscribe({
        next: (item) => {
          this.saving.set(false);
          this.toast.success('¡Publicación creada con éxito!');
          this.announceMatches(item.id);
          this.router.navigate(['/items', item.id]);
        },
        error: (err) => {
          this.saving.set(false);
          this.toast.error(apiErrorMessage(err, 'No se pudo crear la publicación'));
        }
      });
    }
  }

  /** Tras publicar, avisa si ya hay publicaciones que pueden ser el mismo objeto. */
  private announceMatches(itemId: number): void {
    this.itemService.matches(itemId).subscribe({
      next: (matches) => {
        if (matches.length === 0) return;
        const n = matches.length;
        this.toast.info(this.isLost()
          ? `¡Atención! Hay ${n} objeto${n > 1 ? 's' : ''} encontrado${n > 1 ? 's' : ''} que podría${n > 1 ? 'n' : ''} ser el tuyo.`
          : `Hay ${n} persona${n > 1 ? 's' : ''} buscando un objeto parecido. Les hemos avisado.`);
      }
    });
  }

  selectType(type: ItemType): void {
    if (!this.isEdit) this.type.set(type);
  }

  cancel(): void {
    const id = this.editId();
    this.router.navigate(id ? ['/items', id] : ['/']);
  }
}
