class CollectionSortDefault {
  constructor() {
    this.init();
  }

  init() {
    this.sortForm = document.querySelector('.facet-filters-form form');
    this.customSelect = document.querySelector('custom-select');
    this.sortInput = document.querySelector('#SortBy');
    this.productGrid = document.querySelector('#product-grid');
    this.productGridContainer = document.querySelector('#ProductGridContainer');

    if (this.customSelect || this.sortInput) {
      this.bindEvents();
    } else {
      console.error('Error');
    }
  }

  bindEvents() {
    if (this.customSelect) {
      this.customSelect.addEventListener('change', (event) => {
        this.handleSortChange(event.detail.value);
      });
    }

    if (this.sortForm) {
      this.sortForm.addEventListener('submit', (event) => {
        this.handleFormSubmit(event);
      });
    }

    const nativeSelect = document.querySelector('select[name="sort_by"]');
    if (nativeSelect) {
      nativeSelect.addEventListener('change', (event) => {
        this.handleSortChange(event.target.value);
      });
    }

    const allSortInputs = document.querySelectorAll('input[name="sort_by"], select[name="sort_by"]');
    
    allSortInputs.forEach((input, index) => {
      if (input !== nativeSelect) {
        input.addEventListener('change', (event) => {
          this.handleSortChange(event.target.value);
        });
      }
    });
  }

  handleSortChange(sortValue) {
    if (this.sortInput) {
      this.sortInput.value = sortValue;
    }

    this.submitFormWithSortValue(sortValue);
  }

  handleFormSubmit(event) {
    event.preventDefault();
    this.submitForm();
  }

  submitForm() {
    if (this.sortForm && this.sortForm instanceof HTMLFormElement) {
      try {
        const formData = new FormData(this.sortForm);
        const sortValue = formData.get('sort_by');

        if (sortValue) {
          this.submitFormWithSortValue(sortValue);
        } else {
          console.error('No sort_by value found in form');
        }
      } catch (error) {
        console.error('Error creating FormData:', error);
        const sortValue = this.sortInput ? this.sortInput.value : null;
        if (sortValue) {
          this.submitFormWithSortValue(sortValue);
        }
      }
    } else {
      console.error('No valid form found to submit');
    }
  }

  submitFormWithSortValue(sortValue) {
    this.showLoadingState();
    
    const currentUrl = new URL(window.location);
    const newUrl = new URL(currentUrl.origin + currentUrl.pathname);
    
    currentUrl.searchParams.forEach((value, key) => {
      if (key !== 'sort_by') {
        newUrl.searchParams.set(key, value);
      }
    });
    newUrl.searchParams.set('sort_by', sortValue);
    this.updateContent(newUrl.toString());
  }

  async updateContent(url) {
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          'Accept': 'text/html'
        }
      });

      if (response.ok) {
        const html = await response.text();
        this.updateProductGrid(html);
        this.updateUrl(url);

        document.dispatchEvent(new CustomEvent('shopify:collection:updated'));
        document.dispatchEvent(new CustomEvent('collection:sorted', {
          detail: { url: url, productGrid: this.productGrid }
        }));
      } else {
        throw new Error(`Failed to fetch sorted content: ${response.status}`);
      }
    } catch (error) {
      window.location.href = url;
    } finally {
      this.hideLoadingState();
    }
  }

  updateProductGrid(html) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    
    const newProductGridContainer = doc.querySelector('#ProductGridContainer');
    if (newProductGridContainer && this.productGridContainer) {
      this.productGridContainer.innerHTML = newProductGridContainer.innerHTML;
      this.productGrid = document.querySelector('#product-grid');
    } else {
      const newProductGrid = doc.querySelector('#product-grid');
      if (newProductGrid && this.productGrid) {
        this.productGrid.innerHTML = newProductGrid.innerHTML;
      }
    }

    const newProductCount = doc.querySelector('#ProductCountLabelDefault');
    const currentProductCount = document.querySelector('#ProductCountLabelDefault');
    if (newProductCount && currentProductCount) {
      currentProductCount.textContent = newProductCount.textContent;
    }

    this.updateSortDropdown(doc);

    this.reinitializeProductCards();
  }

  updateSortDropdown(doc) {
    const newCustomSelect = doc.querySelector('custom-select');
    const currentCustomSelect = document.querySelector('custom-select');
    
    if (newCustomSelect && currentCustomSelect) {
      const newButtonText = newCustomSelect.querySelector('.custom-select--text');
      const currentButtonText = currentCustomSelect.querySelector('.custom-select--text');
      if (newButtonText && currentButtonText) {
        currentButtonText.textContent = newButtonText.textContent;
      }
      
      const newSelectedItem = newCustomSelect.querySelector('.custom-select--item.selected');
      const currentItems = currentCustomSelect.querySelectorAll('.custom-select--item');
      
      if (newSelectedItem) {
        const selectedValue = newSelectedItem.dataset.value;
        currentItems.forEach(item => {
          item.classList.toggle('selected', item.dataset.value === selectedValue);
        });
      }
      
      const newHiddenInput = newCustomSelect.querySelector('input[type="hidden"]');
      const currentHiddenInput = currentCustomSelect.querySelector('input[type="hidden"]');
      if (newHiddenInput && currentHiddenInput) {
        currentHiddenInput.value = newHiddenInput.value;
      }
    }
  }

  updateUrl(url) {
    window.history.pushState({ path: url }, '', url);
  }

    showLoadingState() {
    if (this.productGrid) {
      this.productGrid.classList.add('loading');
      this.productGrid.style.opacity = '0.6';
      this.productGrid.style.pointerEvents = 'none';
    }
    
    const loadingOverlay = document.querySelector('.loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.style.display = 'block';
      loadingOverlay.style.opacity = '1';
    }
  }

  hideLoadingState() {
    if (this.productGrid) {
      this.productGrid.classList.remove('loading');
      this.productGrid.style.opacity = '';
      this.productGrid.style.pointerEvents = '';
    }
    
    const loadingOverlay = document.querySelector('.loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.style.display = 'none';
      loadingOverlay.style.opacity = '';
    }
  }

  reinitializeProductCards() {
    if (window.ProductCompare) {
      window.ProductCompare.init();
    }

    const lazyImages = document.querySelectorAll('#product-grid img[data-src]');
    if (lazyImages.length > 0 && window.lazyLoadInstance) {
      window.lazyLoadInstance.update();
    }

    document.dispatchEvent(new CustomEvent('collection:sorted', {
      detail: { productGrid: this.productGrid }
    }));
  }
}

class CustomSelect extends HTMLElement {
  constructor() {
    super();
    this.init();
  }

  init() {
    this.button = this.querySelector('.custom-select--button');
    this.list = this.querySelector('.custom-select--list');
    this.items = this.querySelectorAll('.custom-select--item');
    this.input = this.querySelector('input[type="hidden"]');
    this.autoClose = this.dataset.autoClose === 'true';

    this.bindEvents();
  }

  bindEvents() {
    if (this.button) {
      this.button.addEventListener('click', (e) => {
        e.preventDefault();
        this.toggle();
      });
    }

    this.items.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        this.selectItem(item);
      });
    });

    document.addEventListener('click', (e) => {
      if (!this.contains(e.target)) {
        this.close();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.close();
      }
    });
  }

  toggle() {
    this.classList.toggle('open');
  }

  open() {
    this.classList.add('open');
  }

  close() {
    this.classList.remove('open');
  }

  selectItem(item) {
    const value = item.dataset.value;
    const text = item.textContent.trim();

    if (this.input) {
      this.input.value = value;
    }

    const buttonText = this.button.querySelector('.custom-select--text');
    if (buttonText) {
      buttonText.textContent = text;
    }

    this.items.forEach(i => i.classList.remove('selected'));
    item.classList.add('selected');

    if (this.autoClose) {
      this.close();
    }

    this.dispatchEvent(new CustomEvent('change', {
      detail: { value, text }
    }));
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const customSelect = document.querySelector('custom-select');
  const sortInput = document.querySelector('#SortBy');
  const sortForm = document.querySelector('.facet-filters-form form');

  if (customSelect || sortInput) {
    window.collectionSortDefault = new CollectionSortDefault();
  } else {
    console.error('Error');
  }
});

if (document.readyState === 'loading') {
  console.error('Error');
} else {
  setTimeout(() => {
    const customSelect = document.querySelector('custom-select');
    const sortInput = document.querySelector('#SortBy');
    
    if ((customSelect || sortInput) && !window.collectionSortDefault) {
      window.collectionSortDefault = new CollectionSortDefault();
    }
  }, 100);
}

  document.addEventListener('collection:sorted', (event) => {
    if (window.collectionSortDefault && event.detail) {
      window.collectionSortDefault.productGrid = document.querySelector('#product-grid');
      window.collectionSortDefault.productGridContainer = document.querySelector('#ProductGridContainer');
      window.collectionSortDefault.customSelect = document.querySelector('custom-select');
      window.collectionSortDefault.sortInput = document.querySelector('#SortBy');
      window.collectionSortDefault.sortForm = document.querySelector('.facet-filters-form form');
    }
  });

if (!customElements.get('custom-select')) {
  customElements.define('custom-select', CustomSelect);
}

window.addEventListener('popstate', () => {
  window.location.reload();
}); 