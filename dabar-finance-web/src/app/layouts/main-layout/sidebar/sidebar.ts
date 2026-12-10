import { NgOptimizedImage } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RouterLinkActive } from '@angular/router';

interface ItemMenu {
  item: string;
  rota: string;
}

@Component({
  selector: 'app-sidebar',
  imports: [NgOptimizedImage, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})

export class Sidebar {
  
  itensMenu: ItemMenu[] = [
    {item: 'Dashboard', rota: '/dashboard'}
  ]
}
