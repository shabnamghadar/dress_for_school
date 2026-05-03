import React from 'react';

// Adjusted for a character that is roughly 250px wide
export const Dress: React.FC<{ color: string }> = ({ color }) => (
  <svg width="250" height="400" viewBox="0 0 250 400" style={{ position: 'absolute' }}>
    <path d="M75,120 L175,120 L210,300 L40,300 Z" fill={color} stroke="#333" strokeWidth="2" />
    <path d="M75,120 Q125,100 175,120" fill="none" stroke="#333" strokeWidth="2" />
  </svg>
);

export const Top: React.FC<{ color: string }> = ({ color }) => (
  <svg width="250" height="400" viewBox="0 0 250 400" style={{ position: 'absolute' }}>
    <path d="M70,110 L180,110 L190,200 L60,200 Z" fill={color} stroke="#333" strokeWidth="2" />
    <path d="M70,110 L40,140 L60,160 L70,140 Z" fill={color} stroke="#333" strokeWidth="2" />
    <path d="M180,110 L210,140 L190,160 L180,140 Z" fill={color} stroke="#333" strokeWidth="2" />
  </svg>
);

export const Pants: React.FC<{ color: string }> = ({ color }) => (
  <svg width="250" height="400" viewBox="0 0 250 400" style={{ position: 'absolute' }}>
    <path d="M70,200 L180,200 L190,350 L140,350 L125,250 L110,350 L60,350 Z" fill={color} stroke="#333" strokeWidth="2" />
  </svg>
);

export const Skirt: React.FC<{ color: string }> = ({ color }) => (
  <svg width="250" height="400" viewBox="0 0 250 400" style={{ position: 'absolute' }}>
    <path d="M80,200 L170,200 L200,280 L50,280 Z" fill={color} stroke="#333" strokeWidth="2" />
  </svg>
);
