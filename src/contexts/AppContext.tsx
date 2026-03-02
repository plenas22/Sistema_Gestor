'use client';

import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import {
    AppState,
    AppAction,
    InboundRecord,
    OutboundRecord,
    ScheduleIN,
    ScheduleOUT,
    Product,
    Alert,
} from '@/types/logistics';

import {
    fetchInboundItems,
    fetchOutboundItems,
    fetchSchedulesIN,
    fetchSchedulesOUT,
    fetchProducts,
    generateAlerts,
    fetchPerformance,
    fetchAttendance,
    fetchWarnings,
    saveScheduleIN as apiSaveScheduleIN,
    saveScheduleOUT as apiSaveScheduleOUT,
    saveProduct as apiSaveProduct,
    saveProducts as apiSaveProducts,
    updateScheduleIN as apiUpdateScheduleIN,
    updateScheduleOUT as apiUpdateScheduleOUT,
    updateProduct as apiUpdateProduct,
    deleteScheduleIN as apiDeleteScheduleIN,
    deleteScheduleOUT as apiDeleteScheduleOUT,
    deleteProduct as apiDeleteProduct,
} from '@/lib/api';


// ---- Initial State ----

const initialState: AppState = {
    inboundData: [],
    outboundData: [],
    schedulesIN: [],
    schedulesOUT: [],
    alerts: [],
    produtos: [],
    colaboradores: [],
    performanceData: [],
    attendanceData: [],
    warningData: [],
    isLoading: true,
    isSplashVisible: true,
    lastRefresh: null,
};

// ---- Reducer ----

function appReducer(state: AppState, action: AppAction): AppState {
    switch (action.type) {
        case 'SET_INBOUND':
            return { ...state, inboundData: action.payload };
        case 'SET_OUTBOUND':
            return { ...state, outboundData: action.payload };
        case 'SET_SCHEDULES_IN':
            return { ...state, schedulesIN: action.payload };
        case 'SET_SCHEDULES_OUT':
            return { ...state, schedulesOUT: action.payload };
        case 'SET_ALERTS':
            return { ...state, alerts: action.payload };
        case 'SET_PRODUTOS':
            return { ...state, produtos: action.payload };
        case 'SET_COLABORADORES':
            return { ...state, colaboradores: action.payload };
        case 'SET_PERFORMANCE':
            return { ...state, performanceData: action.payload };
        case 'SET_ATTENDANCE':
            return { ...state, attendanceData: action.payload };
        case 'SET_WARNINGS':
            return { ...state, warningData: action.payload };
        case 'SET_LOADING':
            return { ...state, isLoading: action.payload };
        case 'HIDE_SPLASH':
            return { ...state, isSplashVisible: false };
        case 'REFRESH_ALL':
            return {
                ...state,
                inboundData: action.payload.inbound,
                outboundData: action.payload.outbound,
                schedulesIN: action.payload.schedulesIN,
                schedulesOUT: action.payload.schedulesOUT,
                produtos: action.payload.produtos,
                colaboradores: action.payload.colaboradores,
                performanceData: action.payload.performance,
                attendanceData: action.payload.attendance,
                warningData: action.payload.warnings,
                alerts: action.payload.alerts,
                isLoading: false,
                lastRefresh: new Date(),
            };

        default:
            return state;
    }
}

// ---- Context ----

interface AppContextType {
    state: AppState;
    dispatch: React.Dispatch<AppAction>;
    refreshData: () => void;
    addScheduleIN: (items: ScheduleIN[]) => void;
    addScheduleOUT: (items: ScheduleOUT[]) => void;

    addProducts: (items: Product[]) => void;
    updateScheduleIN: (id: string, data: Partial<Omit<ScheduleIN, 'id'>>) => void;
    updateScheduleOUT: (id: string, data: Partial<Omit<ScheduleOUT, 'id'>>) => void;
    updateProduct: (id: string, data: Partial<Omit<Product, 'id'>>) => void;

    updateInbound: (record: InboundRecord) => void;
    updateOutbound: (record: OutboundRecord) => void;
    deleteScheduleIN: (id: string) => void;
    deleteScheduleOUT: (id: string) => void;
    deleteProduct: (id: string) => void;
}


const AppContext = createContext<AppContextType | undefined>(undefined);

// ---- Provider ----

export function AppProvider({ children }: { children: React.ReactNode }) {
    const [state, dispatch] = useReducer(appReducer, initialState);

    // Fetch all data from Supabase
    const refreshData = useCallback(async () => {
        try {
            const [inbound, outbound, schedulesIN, schedulesOUT, produtos, colaboradoresData, performance, attendance, warnings] = await Promise.all([
                fetchInboundItems(),
                fetchOutboundItems(),
                fetchSchedulesIN(),
                fetchSchedulesOUT(),
                fetchProducts(),
                supabase.from('colaboradores').select('*').order('nome'),
                fetchPerformance(),
                fetchAttendance(),
                fetchWarnings()
            ]);


            const alerts = generateAlerts(inbound, outbound, schedulesIN, schedulesOUT);

            // Import mapRow if necessary or define it locally, but since it's used in the page, 
            // maybe it's better to just use the raw data and map in the context.
            // For now, I'll pass the raw data and let the page handle mapping or map here.
            // Actually, let's keep it simple and just fetch in refreshData.

            dispatch({
                type: 'REFRESH_ALL',
                payload: {
                    inbound,
                    outbound,
                    schedulesIN,
                    schedulesOUT,
                    produtos,
                    colaboradores: (colaboradoresData.data || []),
                    performance,
                    attendance,
                    warnings,
                    alerts,
                },
            });

        } catch (err) {
            console.error('refreshData error:', err);
            dispatch({ type: 'SET_LOADING', payload: false });
        }
    }, []);

    // Initial load
    useEffect(() => {
        const timer = setTimeout(() => {
            refreshData();
            setTimeout(() => dispatch({ type: 'HIDE_SPLASH' }), 2500);
        }, 1000);
        return () => clearTimeout(timer);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Real-time synchronization (Supabase Realtime)
    useEffect(() => {
        console.log('📡 [Realtime] Iniciando inscrições...');

        const channel = supabase
            .channel('logistics-realtime-v1')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'inbound_items' }, (p) => {
                console.log('♻️ [Realtime] Mudança detectada: inbound_items', p);
                refreshData();
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'outbound_items' }, (p) => {
                console.log('♻️ [Realtime] Mudança detectada: outbound_items', p);
                refreshData();
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'programacao_in' }, (p) => {
                console.log('♻️ [Realtime] Mudança detectada: programacao_in', p);
                refreshData();
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'programacao_out' }, (p) => {
                console.log('♻️ [Realtime] Mudança detectada: programacao_out', p);
                refreshData();
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'base_produtos' }, (p) => {
                console.log('♻️ [Realtime] Mudança detectada: base_produtos', p);
                refreshData();
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'colaboradores' }, (p) => {
                console.log('♻️ [Realtime] Mudança detectada: colaboradores', p);
                refreshData();
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'advertencia' }, (p) => {
                console.log('♻️ [Realtime] Mudança detectada: advertencia', p);
                refreshData();
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'desempenho' }, (p) => {
                console.log('♻️ [Realtime] Mudança detectada: desempenho', p);
                refreshData();
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'lista_presenca' }, (p) => {
                console.log('♻️ [Realtime] Mudança detectada: lista_presenca', p);
                refreshData();
            })
            .subscribe((status) => {
                console.log(`📡 [Realtime] Status da inscrição: ${status}`);
                if (status === 'SUBSCRIBED') {
                    console.log('✅ [Realtime] Escutando mudanças no banco de dados.');
                }
            });

        return () => {
            console.log('📡 [Realtime] Removendo canal de atualizações.');
            supabase.removeChannel(channel);
        };
    }, [refreshData]);

    // ---- CRUD helpers ----

    const addScheduleIN = async (items: ScheduleIN[]) => {
        for (const item of items) {
            try {
                await apiSaveScheduleIN(item);
            } catch (err) {
                console.error('addScheduleIN error:', err);
            }
        }
        refreshData();
    };

    const addScheduleOUT = async (items: ScheduleOUT[]) => {
        for (const item of items) {
            try {
                await apiSaveScheduleOUT(item);
            } catch (err) {
                console.error('addScheduleOUT error:', err);
            }
        }
        refreshData();
    };

    const addProducts = async (items: Product[]) => {
        try {
            await apiSaveProducts(items);
        } catch (err) {
            console.error('addProducts error:', err);
        }
        refreshData();
    };


    const updateScheduleIN = async (id: string, data: Partial<Omit<ScheduleIN, 'id'>>) => {

        try {
            await apiUpdateScheduleIN(id, data);
            refreshData();
        } catch (err) {
            console.error('updateScheduleIN error:', err);
        }
    };

    const updateScheduleOUT = async (id: string, data: Partial<Omit<ScheduleOUT, 'id'>>) => {
        try {
            await apiUpdateScheduleOUT(id, data);
            refreshData();
        } catch (err) {
            console.error('updateScheduleOUT error:', err);
        }
    };

    const updateProduct = async (id: string, data: Partial<Omit<Product, 'id'>>) => {
        try {
            await apiUpdateProduct(id, data);
            refreshData();
        } catch (err) {
            console.error('updateProduct error:', err);
        }
    };

    const updateInbound = (record: InboundRecord) => {

        const updated = state.inboundData.map((r) => (r.id === record.id ? record : r));
        dispatch({ type: 'SET_INBOUND', payload: updated });
    };

    const updateOutbound = (record: OutboundRecord) => {
        const updated = state.outboundData.map((r) => (r.id === record.id ? record : r));
        dispatch({ type: 'SET_OUTBOUND', payload: updated });
    };

    const deleteScheduleIN = async (id: string) => {
        try {
            await apiDeleteScheduleIN(id);
            dispatch({ type: 'SET_SCHEDULES_IN', payload: state.schedulesIN.filter((s) => s.id !== id) });
        } catch (err) {
            console.error('deleteScheduleIN error:', err);
        }
    };

    const deleteScheduleOUT = async (id: string) => {
        try {
            await apiDeleteScheduleOUT(id);
            dispatch({ type: 'SET_SCHEDULES_OUT', payload: state.schedulesOUT.filter((s) => s.id !== id) });
        } catch (err) {
            console.error('deleteScheduleOUT error:', err);
        }
    };

    const deleteProduct = async (id: string) => {
        try {
            await apiDeleteProduct(id);
            dispatch({ type: 'SET_PRODUTOS', payload: state.produtos.filter((p) => p.id !== id) });
        } catch (err) {
            console.error('deleteProduct error:', err);
        }
    };


    return (
        <AppContext.Provider
            value={{
                state,
                dispatch,
                refreshData,
                addScheduleIN,
                addScheduleOUT,
                addProducts,
                updateScheduleIN,
                updateScheduleOUT,
                updateProduct,
                updateInbound,
                updateOutbound,
                deleteScheduleIN,
                deleteScheduleOUT,
                deleteProduct,

            }}
        >
            {children}
        </AppContext.Provider>
    );
}

// ---- Hook ----

export function useApp() {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error('useApp must be used within an AppProvider');
    }
    return context;
}
