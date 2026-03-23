import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  Firestore,
  collection,
  doc,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { environment } from '../../environments/environment';

export interface ChatMessage {
  id?: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: Timestamp | Date;
}

@Injectable({
  providedIn: 'root',
})
export class ChatService {
  private platformId = inject(PLATFORM_ID);
  private db: Firestore | null = null;

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const app: FirebaseApp = getApps().length ? getApp() : initializeApp(environment.firebase);
      this.db = getFirestore(app);
    }
  }

  listenToMessages(favorId: string, callback: (msgs: ChatMessage[]) => void): Unsubscribe | null {
    if (!this.db) return null;
    const messagesRef = collection(this.db, 'favors', favorId, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'));
    return onSnapshot(q, (snapshot) => {
      const messages: ChatMessage[] = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      } as ChatMessage));
      callback(messages);
    });
  }

  async sendMessage(favorId: string, senderId: string, senderName: string, text: string): Promise<void> {
    if (!this.db || !text.trim()) return;
    const messagesRef = collection(this.db, 'favors', favorId, 'messages');
    await addDoc(messagesRef, {
      senderId,
      senderName,
      text: text.trim(),
      timestamp: Timestamp.now(),
    });
  }
}
