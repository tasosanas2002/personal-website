import { Component, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';

type ContactStatus = 'idle' | 'sending' | 'success' | 'error';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './contact.html',
  styleUrl: './contact.css'
})
export class Contact {
  model = { firstName: '', lastName: '', email: '', message: '' };

  readonly status = signal<ContactStatus>('idle');
  readonly errorMessage = signal<string | null>(null);

  async submit(form: NgForm): Promise<void> {
    if (form.invalid || this.status() === 'sending') {
      form.control.markAllAsTouched();
      return;
    }

    this.status.set('sending');
    this.errorMessage.set(null);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this.model)
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? 'Could not send your message. Please try again later.');
      }

      this.status.set('success');
      form.resetForm();
    } catch (error) {
      this.status.set('error');
      this.errorMessage.set(
        error instanceof Error ? error.message : 'Could not send your message. Please try again later.'
      );
    }
  }
}
