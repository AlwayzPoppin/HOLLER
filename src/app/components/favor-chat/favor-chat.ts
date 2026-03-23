import { Component, inject, signal, Input, Output, EventEmitter, OnInit, OnDestroy, PLATFORM_ID, ElementRef, ViewChild } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ChatService, ChatMessage } from '../../services/chat.service';
import { AuthService } from '../../services/auth.service';
import { Timestamp } from 'firebase/firestore';

@Component({
  selector: 'app-favor-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div class="px-5 py-3 border-b border-slate-100 flex items-center gap-2">
        <mat-icon class="text-emerald-600 text-[20px] h-[20px] w-[20px]">chat</mat-icon>
        <h2 class="text-sm font-semibold text-slate-700">Messages</h2>
        @if (messages().length > 0) {
          <span class="text-xs text-slate-400">({{ messages().length }})</span>
        }
        <div class="ml-auto">
          @if (favorStatus === 'Paid') {
            <span class="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-700 px-2.5 py-0.5 text-[10px] font-semibold">
              <mat-icon class="text-[12px] h-[12px] w-[12px]">verified</mat-icon>
              Payment Secured
            </span>
          } @else if (['Claimed', 'Check-in', 'Completed'].includes(favorStatus)) {
            <span class="inline-flex items-center gap-1 rounded-full bg-blue-50 text-blue-600 px-2.5 py-0.5 text-[10px] font-semibold">
              <mat-icon class="text-[12px] h-[12px] w-[12px]">handshake</mat-icon>
              Task Active
            </span>
          }
        </div>
      </div>

      <!-- Trust & Safety Banner -->
      <div class="px-4 py-2 bg-amber-50 border-b border-amber-100 flex items-center gap-2">
        <mat-icon class="text-amber-500 text-[16px] h-[16px] w-[16px]">shield</mat-icon>
        <span class="text-xs text-amber-700">Keep all payments on Holler. Never share personal info or pay in cash.</span>
      </div>

      <div #chatContainer class="min-h-[200px] max-h-[400px] overflow-y-auto p-4 space-y-3 bg-slate-50 flex-grow">
        @if (messages().length === 0) {
          <div class="flex items-center justify-center h-full text-center">
            <div>
              <mat-icon class="text-slate-300 text-3xl h-8 w-8 mb-2">forum</mat-icon>
              <p class="text-sm text-slate-400">No messages yet. Start the conversation!</p>
            </div>
          </div>
        } @else {
          @for (msg of messages(); track msg.id) {
            <div class="flex" [class.justify-end]="msg.senderId === currentUid()">
              <div class="max-w-[75%] rounded-2xl px-4 py-2 text-sm"
                [ngClass]="msg.senderId === currentUid()
                  ? 'bg-emerald-600 text-white rounded-br-md'
                  : 'bg-white text-slate-800 border border-slate-200 rounded-bl-md shadow-sm'">
                @if (msg.senderId !== currentUid()) {
                  <div class="text-[11px] font-medium mb-0.5"
                    [ngClass]="msg.senderId === currentUid() ? 'text-emerald-200' : 'text-slate-400'">
                    {{ msg.senderName }}
                  </div>
                }
                <p>{{ msg.text }}</p>
                <div class="text-[10px] mt-1 opacity-60 text-right">
                  {{ formatTime(msg.timestamp) }}
                </div>
              </div>
            </div>
          }
        }
      </div>

      <div class="px-4 py-3 border-t border-slate-100 flex gap-2">
        <input [(ngModel)]="newMessage" (keydown.enter)="send()"
          placeholder="Type a message..."
          class="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-200 outline-none">
        <button (click)="send()" [disabled]="!newMessage.trim()"
          class="rounded-xl bg-emerald-600 px-3 py-2 text-white hover:bg-emerald-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
          <mat-icon class="text-[20px] h-[20px] w-[20px]">send</mat-icon>
        </button>
      </div>
    </div>
  `
})
export class FavorChatComponent implements OnInit, OnDestroy {
  @Input() favorId!: string;
  @Input() favorStatus: string = '';
  @Output() messageReceived = new EventEmitter<void>();
  @ViewChild('chatContainer') chatContainer!: ElementRef;

  private chatService = inject(ChatService);
  private auth = inject(AuthService);
  private platformId = inject(PLATFORM_ID);
  private unsubscribe: (() => void) | null = null;

  messages = signal<ChatMessage[]>([]);
  currentUid = signal('');
  newMessage = '';

  ngOnInit() {
    if (!isPlatformBrowser(this.platformId)) return;
    this.currentUid.set(this.auth.user()?.uid || '');

    this.unsubscribe = this.chatService.listenToMessages(this.favorId, (msgs) => {
      const prev = this.messages().length;
      this.messages.set(msgs);
      setTimeout(() => this.scrollToBottom(), 50);

      // Emitting if a new message arrives from the other person
      if (prev > 0 && msgs.length > prev) {
        const lastMsg = msgs[msgs.length - 1];
        if (lastMsg.senderId !== this.currentUid()) {
          this.messageReceived.emit();
        }
      }
    });
  }

  ngOnDestroy() {
    this.unsubscribe?.();
  }

  send() {
    if (!this.newMessage.trim()) return;
    const user = this.auth.user();
    if (!user) return;
    this.chatService.sendMessage(this.favorId, user.uid, user.displayName || 'User', this.newMessage);
    this.newMessage = '';
  }

  formatTime(ts: Timestamp | Date): string {
    const date = ts instanceof Timestamp ? ts.toDate() : new Date(ts as any);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  private scrollToBottom() {
    try {
      this.chatContainer.nativeElement.scrollTop = this.chatContainer.nativeElement.scrollHeight;
    } catch {}
  }
}
