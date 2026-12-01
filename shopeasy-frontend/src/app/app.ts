
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface Book {
  id: number;
  productName: string;
  category: string;
  price: number;
  quantity: number;
}

interface User {
  id?: number;
  name: string;
  email: string;
  password?: string;
  role: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {

  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api';

  page = 'home';
  message = '';
  search = '';

  products: Book[] = [];
  cart: Book[] = [];

  user: User | null = null;

  registerData = {
    name: '',
    email: '',
    password: ''
  };

  loginData = {
    email: '',
    password: ''
  };

  // ================= INITIALIZATION =================

  ngOnInit(): void {

    const savedUser = localStorage.getItem('shopeasyUser');
    const savedCart = localStorage.getItem('shopeasyCart');

    if (savedUser) {
      try {
        const parsedUser: User = JSON.parse(savedUser);

        if (
          parsedUser &&
          parsedUser.email &&
          String(parsedUser.role).toUpperCase().replace(/^ROLE_/, '') === 'USER'
        ) {
          parsedUser.role = 'USER';
          this.user = parsedUser;
          localStorage.setItem(
            'shopeasyUser',
            JSON.stringify(parsedUser)
          );
          this.page = 'user';
        } else {
          localStorage.removeItem('shopeasyUser');
        }

      } catch (error) {
        console.error('Saved user loading error:', error);
        localStorage.removeItem('shopeasyUser');
      }
    }

    if (savedCart) {
      try {
        const parsedCart: Book[] = JSON.parse(savedCart);
        this.cart = Array.isArray(parsedCart) ? parsedCart : [];
      } catch (error) {
        console.error('Cart loading error:', error);
        this.cart = [];
        localStorage.removeItem('shopeasyCart');
      }
    }

    this.loadProducts();
  }

  // ================= USER CHECK =================

  isUser(): boolean {
    return !!this.user &&
      String(this.user.role).toUpperCase().replace(/^ROLE_/, '') === 'USER';
  }

  // ================= SEARCH BOOKS =================

  get filteredProducts(): Book[] {

    const term = this.search.toLowerCase().trim();

    if (!term) {
      return this.products;
    }

    return this.products.filter(book =>
      String(book.productName || '').toLowerCase().includes(term) ||
      String(book.category || '').toLowerCase().includes(term)
    );
  }

  // ================= CART TOTAL =================

  get cartTotal(): number {

    return this.cart.reduce(
      (total, item) => total + Number(item.price || 0),
      0
    );
  }

  // ================= LOAD PRODUCTS =================

  loadProducts(): void {

    this.http.get<Book[]>(`${this.apiUrl}/products`).subscribe({

      next: (data) => {
        this.products = Array.isArray(data) ? data : [];
      },

      error: (error) => {
        console.error('Product loading error:', error);
        this.message =
          'Unable to load books. Check whether the backend is running.';
      }
    });
  }

  // ================= REGISTRATION =================

  register(): void {

    const payload = {
      name: this.registerData.name.trim(),
      email: this.registerData.email.trim().toLowerCase(),
      password: this.registerData.password,
      role: 'USER'
    };

    if (!payload.name || !payload.email || !payload.password) {
      this.message = 'Please fill in all registration fields.';
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      this.message = 'Please enter a valid email address.';
      return;
    }

    if (payload.password.length < 6) {
      this.message = 'Password must contain at least 6 characters.';
      return;
    }

    this.http.post<User>(
      `${this.apiUrl}/users/register`,
      payload
    ).subscribe({

      next: (response) => {

        this.message = 'USER account created successfully. Please sign in.';

        this.loginData = {
          email: payload.email,
          password: ''
        };

        this.registerData = {
          name: '',
          email: '',
          password: ''
        };

        this.page = 'login';
      },

      error: (error) => {
        console.error('Registration error:', error);

        this.message = this.getErrorMessage(
          error,
          'Registration failed. This email may already be registered.'
        );
      }
    });
  }

  // ================= LOGIN =================

  login(): void {

    const email = this.loginData.email.trim().toLowerCase();
    const password = this.loginData.password;

    if (!email || !password) {
      this.message = 'Please enter your email and password.';
      return;
    }

    this.http.post<User>(
      `${this.apiUrl}/users/login`,
      { email, password }
    ).subscribe({

      next: (response) => {

        const actualRole = String(response?.role || '')
          .toUpperCase()
          .replace(/^ROLE_/, '')
          .trim();

        if (actualRole !== 'USER') {
          this.message = 'Only USER accounts are supported.';
          return;
        }

        const loggedInUser: User = {
          id: response.id,
          name: response.name,
          email: response.email,
          role: 'USER'
        };

        this.user = loggedInUser;

        localStorage.setItem(
          'shopeasyUser',
          JSON.stringify(loggedInUser)
        );

        this.loginData = {
          email: '',
          password: ''
        };

        this.message = 'Login successful!';

        this.page = 'user';
        this.loadProducts();
      },

      error: (error) => {
        console.error('Login error:', error);

        this.message = this.getErrorMessage(
          error,
          'Invalid email or password. Please check your credentials.'
        );
      }
    });
  }

  // ================= LOGOUT =================

  logout(): void {

    this.user = null;

    localStorage.removeItem('shopeasyUser');

    this.page = 'home';
    this.message = 'You have been logged out.';
  }

  // ================= OPEN USER DASHBOARD =================

  openUserDashboard(): void {

    if (!this.isUser()) {
      this.page = 'login';
      this.message = 'Please sign in to access your account.';
      return;
    }

    this.page = 'user';
    this.loadProducts();
  }

  // ================= ADD TO CART =================

  addToCart(book: Book): void {

    if (!this.isUser()) {
      this.message = 'Please sign in to add books to your cart.';
      this.page = 'login';
      return;
    }

    if (book.quantity <= 0) {
      this.message = 'This book is currently out of stock.';
      return;
    }

    this.cart.push({ ...book });

    localStorage.setItem(
      'shopeasyCart',
      JSON.stringify(this.cart)
    );

    this.message = `${book.productName} added to your bag.`;
  }

  // ================= REMOVE FROM CART =================

  removeFromCart(index: number): void {

    const removed = this.cart[index];

    if (!removed) {
      return;
    }

    this.cart.splice(index, 1);

    localStorage.setItem(
      'shopeasyCart',
      JSON.stringify(this.cart)
    );

    this.message = `${removed.productName} removed from your bag.`;
  }

  // ================= BOOK COVER IMAGES =================

  getBookCover(bookName: string): string {

    const normalizedName = String(bookName || '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .replace(/\s+workbook$/i, '')
      .trim();

    const covers: { [key: string]: string } = {

      'clean code': '9780132350884',
      'atomic habits': '9780735211292',
      'the alchemist': '9780061122415',
      'rich dad poor dad': '9781612680194',
      'the psychology of money': '9780857197689',
      'deep work': '9781455586691',
      'ikigai': '9780143130727',
      'think and grow rich': '9781585424337',
      'the 7 habits of highly effective people': '9781982137274',
      'the power of habit': '9780812981605',
      'zero to one': '9780804139298',
      'the 5 am club': '9781443456623',
      'wings of fire': '9788173711466',
      'the secret': '9781582701707',
      'the intelligent investor': '9780060555665'
    };

    const isbn = covers[normalizedName];

    if (isbn) {
      return `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;
    }

    return 'https://placehold.co/300x420/f0ece4/35443a?text=Book+Cover';
  }

  // ================= ERROR MESSAGE =================

  private getErrorMessage(error: any, fallback: string): string {

    return error?.error?.message ||
      error?.error?.error ||
      error?.error?.details ||
      error?.message ||
      fallback;
  }

}
