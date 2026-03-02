'use client';

import React from 'react';
import { AppProvider } from '@/contexts/AppContext';
import Sidebar from '@/components/layout/Sidebar';
import AlertTicker from '@/components/layout/AlertTicker';
import SplashScreen from '@/components/layout/SplashScreen';

export default function ClientLayout({ children }: { children: React.ReactNode }) {
    return (
        <AppProvider>
            <SplashScreen />
            <div className="flex h-screen overflow-hidden">
                {/* Fixed sidebar */}
                <Sidebar />

                {/* Main content area */}
                <div className="flex-1 flex flex-col overflow-hidden">
                    {/* Alert ticker */}
                    <AlertTicker />

                    {/* Scrollable content */}
                    <main className="flex-1 overflow-y-auto p-4 lg:p-6 bg-background">
                        {children}
                    </main>
                </div>
            </div>
        </AppProvider>
    );
}
