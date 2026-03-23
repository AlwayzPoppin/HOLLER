import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Favor } from '../models/favor.model';

export interface FavorsResponse {
  available: Favor[];
  upcoming: (Favor & { availableAt: string })[];
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private http = inject(HttpClient);

  getFavors(userId: string): Observable<FavorsResponse> {
    return this.http.get<FavorsResponse>(`/api/favors?userId=${userId}`);
  }

  getFavor(favorId: string): Observable<Favor> {
    return this.http.get<Favor>(`/api/favors/${favorId}`);
  }

  getMyFavors(userId: string): Observable<Favor[]> {
    return this.http.get<Favor[]>(`/api/favors/mine?userId=${userId}`);
  }

  postFavor(favor: Partial<Favor>): Observable<Favor> {
    return this.http.post<Favor>('/api/favors', favor);
  }

  editFavor(favorId: string, updates: { title?: string; description?: string; pay?: number; userId: string }): Observable<Favor> {
    return this.http.patch<Favor>(`/api/favors/${favorId}`, updates);
  }

  addFavorite(userId: string, doerId: string): Observable<{ success: boolean, favorites: string[] }> {
    return this.http.post<{ success: boolean, favorites: string[] }>(`/api/users/${userId}/favorites`, { doerId });
  }

  updateFavorStatus(favorId: string, status: string, doerId?: string): Observable<Favor> {
    return this.http.patch<Favor>(`/api/favors/${favorId}/status`, { status, doerId });
  }

  cancelFavor(favorId: string, userId: string): Observable<Favor> {
    return this.http.patch<Favor>(`/api/favors/${favorId}/cancel`, { userId });
  }

  rateFavor(favorId: string, userId: string, score: number): Observable<Favor> {
    return this.http.post<Favor>(`/api/favors/${favorId}/rate`, { userId, score });
  }

  flagFavor(favorId: string, userId: string, reason: string): Observable<{ success: boolean }> {
    return this.http.post<{ success: boolean }>(`/api/favors/${favorId}/flag`, { userId, reason });
  }

  getPros(): Observable<any[]> {
    return this.http.get<any[]>('/api/pros');
  }

  getPro(proId: string): Observable<any> {
    return this.http.get<any>(`/api/pro/${proId}`);
  }

  getUserProfile(userId: string): Observable<any> {
    return this.http.get<any>(`/api/users/${userId}/profile`);
  }

  updateProfile(userId: string, updates: any): Observable<any> {
    return this.http.patch<any>(`/api/users/${userId}`, updates);
  }

}
