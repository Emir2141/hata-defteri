import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUser,
  getChronicAnalytics,
  getUsers,
  setApiUserId,
} from '../api/client';
import type {
  ChronicAnalyticsResponse,
  CreateUserPayload,
  MistakeDetail,
  StudyMode,
  UserProfile,
} from '../types';

export type AppTab = 'workspace' | 'analytics' | 'guide';

const STORAGE_USER_KEY = 'hata_defteri_active_user_id';

interface AppContextValue {
  users: UserProfile[];
  activeUser: UserProfile | null;
  activeMode: StudyMode;
  activeTab: AppTab;
  selectedMistake: MistakeDetail | null;
  analytics: ChronicAnalyticsResponse | null;
  loadingUsers: boolean;
  loadingAnalytics: boolean;
  userError: string | null;
  refreshUsers: () => Promise<void>;
  selectUser: (user: UserProfile) => void;
  createProfile: (payload: CreateUserPayload) => Promise<UserProfile>;
  logoutProfile: () => void;
  setActiveMode: (mode: StudyMode) => void;
  setActiveTab: (tab: AppTab) => void;
  setSelectedMistake: (mistake: MistakeDetail | null) => void;
  refreshAnalytics: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [activeUser, setActiveUser] = useState<UserProfile | null>(null);
  const [activeMode, setActiveModeState] = useState<StudyMode>('yks');
  const [activeTab, setActiveTab] = useState<AppTab>('workspace');
  const [selectedMistake, setSelectedMistake] = useState<MistakeDetail | null>(null);
  const [analytics, setAnalytics] = useState<ChronicAnalyticsResponse | null>(null);
  const [loadingUsers, setLoadingUsers] = useState<boolean>(true);
  const [loadingAnalytics, setLoadingAnalytics] = useState<boolean>(false);
  const [userError, setUserError] = useState<string | null>(null);

  const selectUser = useCallback((user: UserProfile) => {
    setApiUserId(user.id);
    setActiveUser(user);
    setActiveModeState(user.default_mode || 'yks');
    setSelectedMistake(null);
    try {
      localStorage.setItem(STORAGE_USER_KEY, String(user.id));
    } catch {
      // localStorage erişilemezse sessizce geç
    }
  }, []);

  const logoutProfile = useCallback(() => {
    setApiUserId(null);
    setActiveUser(null);
    setSelectedMistake(null);
    setAnalytics(null);
    try {
      localStorage.removeItem(STORAGE_USER_KEY);
    } catch {
      // ignore
    }
  }, []);

  const refreshUsers = useCallback(async () => {
    setLoadingUsers(true);
    setUserError(null);
    try {
      const list = await getUsers();
      setUsers(list);

      let savedId: number | null = null;
      try {
        const raw = localStorage.getItem(STORAGE_USER_KEY);
        if (raw) savedId = Number(raw);
      } catch {
        savedId = null;
      }

      if (savedId && Number.isFinite(savedId)) {
        const found = list.find((u) => u.id === savedId);
        if (found) {
          setApiUserId(found.id);
          setActiveUser(found);
          setActiveModeState(found.default_mode || 'yks');
        }
      }
    } catch (err) {
      setUserError(err instanceof Error ? err.message : 'Profiller yüklenemedi.');
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  const createProfile = useCallback(
    async (payload: CreateUserPayload) => {
      const created = await createUser(payload);
      setUsers((prev) => [...prev, created]);
      selectUser(created);
      return created;
    },
    [selectUser]
  );

  const setActiveMode = useCallback((mode: StudyMode) => {
    setActiveModeState(mode);
    setSelectedMistake(null);
  }, []);

  const refreshAnalytics = useCallback(async () => {
    if (!activeUser) {
      setAnalytics(null);
      return;
    }
    setLoadingAnalytics(true);
    try {
      const data = await getChronicAnalytics(activeMode);
      setAnalytics(data);
    } catch {
      // Analitik alınamazsa mevcut durumu koru
    } finally {
      setLoadingAnalytics(false);
    }
  }, [activeUser, activeMode]);

  useEffect(() => {
    void refreshUsers();
  }, [refreshUsers]);

  useEffect(() => {
    if (activeUser) {
      void refreshAnalytics();
    }
  }, [activeUser, refreshAnalytics]);

  return (
    <AppContext.Provider
      value={{
        users,
        activeUser,
        activeMode,
        activeTab,
        selectedMistake,
        analytics,
        loadingUsers,
        loadingAnalytics,
        userError,
        refreshUsers,
        selectUser,
        createProfile,
        logoutProfile,
        setActiveMode,
        setActiveTab,
        setSelectedMistake,
        refreshAnalytics,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp yalnızca AppProvider içinde kullanılabilir.');
  }
  return ctx;
}
