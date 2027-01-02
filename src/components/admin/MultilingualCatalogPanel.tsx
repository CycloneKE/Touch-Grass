import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Archive,
  BookOpen,
  CheckCircle2,
  Database,
  Globe2,
  Languages,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Send,
  Sparkles,
  X,
} from '../icons';
import { useAuth } from '../../lib/authContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  CONTENT_SCHEMA_LIMITS,
  EAST_AFRICAN_LOCALES,
  resolveLocalizedContent,
  validateContentItemPayload,
  validateTranslationPayload,
  type ContentItemDoc,
  type ContentKind,
  type ContentPackDoc,
  type ContentStatus,
  type ContentTranslationDoc,
  type TranslationStatus,
} from '../../shared/contentSchema';
import { CURATED_PACKS } from '../../shared/packList';
import type { DifficultyTier, PlayMode, PromptItem, RoundFormat } from '../../shared/types';

type CatalogSource = 'firestore_admin' | 'firestore_public' | 'local_preview';

interface CatalogItemRecord {
  item: ContentItemDoc;
  translations: Record<string, ContentTranslationDoc>;
  source: CatalogSource;
}

const FORMAT_OPTIONS: RoundFormat[] = [
  'kitendawili',
  'sheng_bluff',
  'kcpe_revenge',
  'matatu_madness',
  'mama_mboga',
  'name_the_jam',
  'county_clash',
  'una_uhakika',
  'music_history',
  'roots',
  'made_in_africa',
  'think_twice',
  'bluff_facts',
  'pub_nostalgia',
  'guess_reference',
  'football',
  'movies',
  'pop_culture',
  'sports',
  'online_life',
  'icebreaker',
];

const KIND_OPTIONS: Array<{ value: ContentKind | 'all'; label: string }> = [
  { value: 'all', label: 'All Kinds' },
  { value: 'trivia', label: 'Trivia' },
  { value: 'riddle', label: 'Riddle / Kitendawili' },
  { value: 'icebreaker', label: 'Icebreaker' },
];

const STATUS_OPTIONS: Array<{ value: ContentStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All Statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'in_review', label: 'In Review' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
];

const TRANSLATION_STATUS_OPTIONS: TranslationStatus[] = [
  'machine_draft',
  'community_suggested',
  'native_reviewed',
  'verified',
];

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function slugToSafeId(raw: string, prefix: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  if (cleaned.length >= 2) return cleaned;
  return `${prefix}_${Date.now().toString(36)}`;
}

/** The app holds no questions, so the server is asked for a few and for the size of each pack. */
async function loadQuestionBank(token: string): Promise<{ sample: PromptItem[]; packSizes: Record<string, number> }> {
  try {
    const res = await fetch('/api/admin/question-bank', { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) return await res.json();
  } catch {
    // The panel still opens, without the preview.
  }
  return { sample: [], packSizes: {} };
}

function buildLocalPreviewCatalog(sample: PromptItem[]): CatalogItemRecord[] {
  const now = new Date().toISOString();
  return sample.map((p) => {
    const kind: ContentKind =
      p.format === 'kitendawili'
        ? 'riddle'
        : p.format === 'icebreaker'
        ? 'icebreaker'
        : 'trivia';
    const availableLocales = ['en'];
    const translations: Record<string, ContentTranslationDoc> = {
      en: {
        locale: 'en',
        prompt: (p.englishPrompt ?? p.prompt).slice(0, CONTENT_SCHEMA_LIMITS.promptMaxLength),
        options: (p.options ?? []).slice(0, CONTENT_SCHEMA_LIMITS.maxOptions),
        answer: (p.answer ?? '').slice(0, CONTENT_SCHEMA_LIMITS.answerMaxLength),
        acceptedKeywords: (p.acceptedKeywords ?? []).slice(
          0,
          CONTENT_SCHEMA_LIMITS.maxAcceptedKeywords
        ),
        culturalNote: (p.culturalNote ?? '').slice(0, CONTENT_SCHEMA_LIMITS.culturalNoteMaxLength),
        translationStatus: 'verified',
        isCanonical: true,
        containsSlang: p.format === 'sheng_bluff',
        regionSpecific: true,
        updatedAt: now,
      },
    };

    if (p.swahiliPrompt?.trim()) {
      availableLocales.push('sw-KE');
      translations['sw-KE'] = {
        locale: 'sw-KE',
        baseLocale: 'en',
        prompt: p.swahiliPrompt.slice(0, CONTENT_SCHEMA_LIMITS.promptMaxLength),
        options: (p.swahiliOptions ?? p.options ?? []).slice(0, CONTENT_SCHEMA_LIMITS.maxOptions),
        answer: (p.swahiliAnswer ?? p.answer ?? '').slice(0, CONTENT_SCHEMA_LIMITS.answerMaxLength),
        acceptedKeywords: [],
        culturalNote: (p.swahiliCulturalNote ?? p.culturalNote ?? '').slice(
          0,
          CONTENT_SCHEMA_LIMITS.culturalNoteMaxLength
        ),
        translationStatus: 'native_reviewed',
        isCanonical: false,
        containsSlang: false,
        regionSpecific: true,
        updatedAt: now,
      };
    }

    if (p.shengPrompt?.trim() || p.format === 'sheng_bluff') {
      availableLocales.push('x-sheng');
      translations['x-sheng'] = {
        locale: 'x-sheng',
        baseLocale: 'sw-KE',
        prompt: (p.shengPrompt ?? p.prompt).slice(0, CONTENT_SCHEMA_LIMITS.promptMaxLength),
        options: (p.options ?? []).slice(0, CONTENT_SCHEMA_LIMITS.maxOptions),
        answer: (p.answer ?? '').slice(0, CONTENT_SCHEMA_LIMITS.answerMaxLength),
        acceptedKeywords: [],
        culturalNote: (p.culturalNote ?? '').slice(0, CONTENT_SCHEMA_LIMITS.culturalNoteMaxLength),
        translationStatus: 'verified',
        isCanonical: false,
        containsSlang: true,
        regionSpecific: true,
        updatedAt: now,
      };
    }

    const base: ContentItemDoc = {
      id: p.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128),
      kind,
      format: p.format,
      status: 'published',
      tier: p.tier,
      easinessScore: (p.easinessScore ?? 3) as 1 | 2 | 3 | 4 | 5,
      defaultLocale: 'en',
      availableLocales,
      countryCodes: ['KE'],
      regionCodes: ['EA', 'KE'],
      modes: (p.modes.length > 0 ? p.modes : ['squad']) as PlayMode[],
      occasions: p.occasions.length > 0 ? p.occasions : ['squad'],
      energies: p.energies.length > 0 ? p.energies : ['chill'],
      tags: [p.format, p.category ?? 'kenya'].filter(Boolean).slice(0, 10),
      isSpicy: Boolean(p.isSpicy),
      requiresAgeGate: false,
      canonicalPromptPreview: (p.englishPrompt ?? p.prompt).slice(0, 160),
      canonicalAnswerPreview: p.answer ? p.answer.slice(0, 80) : undefined,
      correctOptionIndex: typeof p.correctIndex === 'number' ? p.correctIndex : -1,
      sourceAttribution: p.credit?.slice(0, 200),
      schemaVersion: 1,
      version: 1,
      createdByUid: 'bundled_seed',
      updatedByUid: 'bundled_seed',
      createdAt: now,
      updatedAt: now,
      publishedAt: now,
      ...(kind === 'trivia'
        ? {
            triviaMeta: {
              answerType:
                p.options && p.options.length > 0 ? 'multiple_choice' : 'open_text',
              category: p.category,
              countyName: p.countyName,
            },
          }
        : kind === 'riddle'
        ? {
            riddleMeta: {
              tradition: 'Swahili coast',
              riddleType: 'kitendawili',
              hasCallResponse: true,
            },
          }
        : {
            icebreakerMeta: {
              subType: p.icebreakerSubType ?? 'most_likely',
              minPlayers: 2,
              maxPlayers: 12,
              estimatedSeconds: 45,
              requiresPartnerSync: false,
              followUpAllowed: true,
            },
          }),
    };

    return { item: base, translations, source: 'local_preview' as const };
  });
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function createEmptyItemDraft(uid: string): ContentItemDoc {
  const now = new Date().toISOString();
  return {
    id: `item_${Date.now().toString(36)}`,
    kind: 'trivia',
    format: 'sheng_bluff',
    status: 'draft',
    tier: 'kati',
    easinessScore: 3,
    defaultLocale: 'en',
    availableLocales: ['en'],
    countryCodes: ['KE'],
    regionCodes: ['EA', 'KE'],
    originCommunity: '',
    modes: ['squad', 'big_room'],
    occasions: ['pub'],
    energies: ['lit'],
    tags: ['kenya'],
    isSpicy: false,
    requiresAgeGate: false,
    canonicalPromptPreview: '',
    canonicalAnswerPreview: '',
    correctOptionIndex: 0,
    sourceAttribution: '',
    triviaMeta: { answerType: 'multiple_choice', category: 'Culture' },
    schemaVersion: 1,
    version: 1,
    createdByUid: uid || 'admin_draft',
    updatedByUid: uid || 'admin_draft',
    createdAt: now,
    updatedAt: now,
  };
}

function createEmptyTranslationDraft(locale: string, baseLocale?: string): ContentTranslationDoc {
  return {
    locale,
    baseLocale: baseLocale ?? (locale === 'en' ? undefined : 'en'),
    prompt: '',
    alternatePhrasing: '',
    options: ['', '', '', ''],
    answer: '',
    acceptedKeywords: [],
    hint: '',
    culturalNote: '',
    riddleCall: locale.startsWith('sw') ? 'Kitendawili?' : undefined,
    riddleResponse: locale.startsWith('sw') ? 'Tega!' : undefined,
    pronunciationGuide: '',
    translationStatus: 'native_reviewed',
    isCanonical: locale === 'en',
    containsSlang: locale === 'x-sheng',
    regionSpecific: locale !== 'en',
    updatedAt: new Date().toISOString(),
  };
}

export function MultilingualCatalogPanel({ token }: { token: string }) {
  const { firebaseUser, openAuthModal } = useAuth();

  const [records, setRecords] = useState<CatalogItemRecord[]>([]);
  const [packs, setPacks] = useState<ContentPackDoc[]>([]);
  const [source, setSource] = useState<CatalogSource>('local_preview');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filters
  const [kindFilter, setKindFilter] = useState<ContentKind | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ContentStatus | 'all'>('all');
  const [localeFilter, setLocaleFilter] = useState<string>('x-sheng');
  const [searchQuery, setSearchQuery] = useState('');

  // Create/Edit item modal state
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingIsNew, setEditingIsNew] = useState(true);
  const [itemDraft, setItemDraft] = useState<ContentItemDoc>(() => createEmptyItemDraft(''));
  const [savingItem, setSavingItem] = useState(false);

  // Translation drawer state
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [editingLocale, setEditingLocale] = useState<string>('x-sheng');
  const [translationDraft, setTranslationDraft] = useState<ContentTranslationDoc>(() =>
    createEmptyTranslationDraft('x-sheng', 'sw-KE')
  );
  const [savingTranslation, setSavingTranslation] = useState(false);
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);

  const canWriteFirestore = Boolean(
    firebaseUser && firebaseUser.emailVerified && source === 'firestore_admin'
  );

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    setNotice(null);

    const bank = await loadQuestionBank(token);
    const previewFallback = buildLocalPreviewCatalog(bank.sample);
    const previewPacks: ContentPackDoc[] = CURATED_PACKS.map((p, idx) => ({
      id: p.id,
      slug: p.slug,
      status: 'published',
      defaultLocale: p.primaryLocale,
      titleByLocale: { en: p.titleEn, 'sw-KE': p.titleSw, 'x-sheng': p.titleSheng },
      descriptionByLocale: { en: p.taglineEn, 'sw-KE': p.taglineSw, 'x-sheng': p.taglineSheng },
      countryScope: ['KE'],
      availableLocales: ['en', 'sw-KE', 'x-sheng'],
      isFeatured: p.isFeatured,
      isSeasonal: false,
      displayOrder: idx,
      itemCount: bank.packSizes[p.id] ?? 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    let detectedSource: CatalogSource = 'local_preview';
    let itemDocs: ContentItemDoc[] = [];

    // 1. Attempt full admin read on content_items (bounded limit 50)
    try {
      const adminSnap = await getDocs(query(collection(db, 'content_items'), limit(50)));
      detectedSource = 'firestore_admin';
      itemDocs = adminSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as ContentItemDoc),
          id: typeof data.id === 'string' ? data.id : d.id,
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
          publishedAt: data.publishedAt ? timestampToIso(data.publishedAt) : undefined,
        };
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isPermDenied = msg.toLowerCase().includes('permission');

      // 2. Fallback to published-only public query
      if (isPermDenied) {
        try {
          const pubSnap = await getDocs(
            query(collection(db, 'content_items'), where('status', '==', 'published'), limit(50))
          );
          detectedSource = pubSnap.size > 0 ? 'firestore_public' : 'local_preview';
          itemDocs = pubSnap.docs.map((d) => {
            const data = d.data();
            return {
              ...(data as ContentItemDoc),
              id: typeof data.id === 'string' ? data.id : d.id,
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
              publishedAt: data.publishedAt ? timestampToIso(data.publishedAt) : undefined,
            };
          });
        } catch {
          detectedSource = 'local_preview';
        }
      } else {
        setErrorMsg('Could not reach Firestore catalog. Showing local preview.');
        detectedSource = 'local_preview';
      }
    }

    // Load packs (bounded limit 20)
    try {
      const packsQuery =
        detectedSource === 'firestore_admin'
          ? query(collection(db, 'content_packs'), limit(20))
          : query(collection(db, 'content_packs'), where('status', '==', 'published'), limit(20));
      const packSnap = await getDocs(packsQuery);
      if (packSnap.size > 0) {
        setPacks(
          packSnap.docs.map((d) => {
            const data = d.data();
            return {
              ...(data as ContentPackDoc),
              id: typeof data.id === 'string' ? data.id : d.id,
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
            };
          })
        );
      } else {
        setPacks(previewPacks);
      }
    } catch {
      setPacks(previewPacks);
    }

    if (itemDocs.length === 0 && detectedSource !== 'firestore_admin') {
      setSource('local_preview');
      setRecords(previewFallback);
      setLoading(false);
      return;
    }

    // Load translations for each item (bounded limit 15 per item)
    const hydrated: CatalogItemRecord[] = await Promise.all(
      itemDocs.map(async (item) => {
        const translations: Record<string, ContentTranslationDoc> = {};
        try {
          const tSnap = await getDocs(
            query(collection(db, 'content_items', item.id, 'translations'), limit(15))
          );
          for (const tDoc of tSnap.docs) {
            const tData = tDoc.data();
            const loc = typeof tData.locale === 'string' ? tData.locale : tDoc.id;
            translations[loc] = {
              ...(tData as ContentTranslationDoc),
              locale: loc,
              updatedAt: timestampToIso(tData.updatedAt),
            };
          }
        } catch {
          // Ignore individual translation load error and show item metadata
        }
        return { item, translations, source: detectedSource };
      })
    );

    hydrated.sort((a, b) => b.item.updatedAt.localeCompare(a.item.updatedAt));
    setSource(detectedSource);
    setRecords(hydrated);
    setLoading(false);
  }, [token]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog, firebaseUser?.uid]);

  const selectedRecord = useMemo(
    () => records.find((r) => r.item.id === selectedRecordId) ?? null,
    [records, selectedRecordId]
  );

  // Sync translation draft whenever user switches item or locale tab
  useEffect(() => {
    if (!selectedRecord) return;
    const existing = selectedRecord.translations[editingLocale];
    if (existing) {
      setTranslationDraft({
        ...existing,
        options: existing.options.length > 0 ? [...existing.options] : [],
        acceptedKeywords: [...existing.acceptedKeywords],
      });
    } else {
      const localeMeta = EAST_AFRICAN_LOCALES.find((l) => l.locale === editingLocale);
      const baseLocale = localeMeta?.fallbackChain[1] ?? (editingLocale === 'en' ? undefined : 'en');
      setTranslationDraft(createEmptyTranslationDraft(editingLocale, baseLocale));
    }
  }, [selectedRecord, editingLocale]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (kindFilter !== 'all' && rec.item.kind !== kindFilter) return false;
      if (statusFilter !== 'all' && rec.item.status !== statusFilter) return false;
      if (q) {
        const hay = `${rec.item.id} ${rec.item.format} ${rec.item.canonicalPromptPreview} ${rec.item.canonicalAnswerPreview ?? ''} ${rec.item.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, kindFilter, statusFilter, searchQuery]);

  const liveItemErrors = useMemo(() => validateContentItemPayload(itemDraft), [itemDraft]);

  const liveTranslationErrors = useMemo(
    () => validateTranslationPayload(translationDraft, selectedRecord?.item.correctOptionIndex ?? -1),
    [translationDraft, selectedRecord]
  );

  const openCreateItem = () => {
    setEditingIsNew(true);
    setItemDraft(createEmptyItemDraft(firebaseUser?.uid ?? 'admin_draft'));
    setItemModalOpen(true);
    setErrorMsg(null);
    setNotice(null);
  };

  const openEditItem = (item: ContentItemDoc) => {
    setEditingIsNew(false);
    setItemDraft({
      ...item,
      availableLocales: [...item.availableLocales],
      countryCodes: [...item.countryCodes],
      regionCodes: [...item.regionCodes],
      modes: [...item.modes],
      occasions: [...item.occasions],
      energies: [...item.energies],
      tags: [...item.tags],
    });
    setItemModalOpen(true);
    setErrorMsg(null);
    setNotice(null);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNotice(null);

    const safeId = editingIsNew ? slugToSafeId(itemDraft.id, itemDraft.kind) : itemDraft.id;
    const normalized: ContentItemDoc = {
      ...itemDraft,
      id: safeId,
      originCommunity: itemDraft.originCommunity?.trim() || undefined,
      canonicalAnswerPreview: itemDraft.canonicalAnswerPreview?.trim() || undefined,
      sourceAttribution: itemDraft.sourceAttribution?.trim() || undefined,
      updatedByUid: firebaseUser?.uid ?? 'admin_draft',
      createdByUid: editingIsNew ? firebaseUser?.uid ?? 'admin_draft' : itemDraft.createdByUid,
      version: editingIsNew ? 1 : itemDraft.version + 1,
      updatedAt: new Date().toISOString(),
    };

    const validationErrors = validateContentItemPayload(normalized);
    if (validationErrors.length > 0) {
      setErrorMsg(validationErrors[0]);
      return;
    }

    if (!canWriteFirestore || !firebaseUser) {
      setErrorMsg(
        'Validation passed! Sign in with an allowlisted Google admin account in /admins/{uid} to write to Firestore.'
      );
      return;
    }

    setSavingItem(true);
    const docPath = `content_items/${normalized.id}`;
    const docRef = doc(db, 'content_items', normalized.id);

    try {
      if (editingIsNew) {
        const payload = stripUndefined({
          ...normalized,
          status: 'draft',
          version: 1,
          createdByUid: firebaseUser.uid,
          updatedByUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await setDoc(docRef, payload);

        const revId = `rev_${Date.now().toString(36)}`;
        await setDoc(doc(db, 'content_items', normalized.id, 'revisions', revId), {
          id: revId,
          version: 1,
          changeType: 'create',
          summary: `Created ${normalized.kind} item (${normalized.format})`,
          editorUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
        });
        setNotice(`Created "${normalized.id}" and logged revision v1.`);
      } else {
        // Strict firestore.rules metadata affectedKeys allowlist
        const updatePayload = stripUndefined({
          format: normalized.format,
          tier: normalized.tier,
          easinessScore: normalized.easinessScore,
          defaultLocale: normalized.defaultLocale,
          availableLocales: normalized.availableLocales,
          countryCodes: normalized.countryCodes,
          regionCodes: normalized.regionCodes,
          originCommunity: normalized.originCommunity,
          modes: normalized.modes,
          occasions: normalized.occasions,
          energies: normalized.energies,
          tags: normalized.tags,
          isSpicy: normalized.isSpicy,
          requiresAgeGate: normalized.requiresAgeGate,
          canonicalPromptPreview: normalized.canonicalPromptPreview,
          canonicalAnswerPreview: normalized.canonicalAnswerPreview,
          correctOptionIndex: normalized.correctOptionIndex,
          sourceAttribution: normalized.sourceAttribution,
          triviaMeta: normalized.triviaMeta,
          riddleMeta: normalized.riddleMeta,
          icebreakerMeta: normalized.icebreakerMeta,
          version: normalized.version,
          updatedByUid: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        });
        await updateDoc(docRef, updatePayload);

        const revId = `rev_${Date.now().toString(36)}`;
        await setDoc(doc(db, 'content_items', normalized.id, 'revisions', revId), {
          id: revId,
          version: normalized.version,
          changeType: 'edit_metadata',
          summary: `Updated metadata to v${normalized.version}`,
          editorUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
        });
        setNotice(`Updated "${normalized.id}" to v${normalized.version}.`);
      }

      setItemModalOpen(false);
      await loadCatalog();
    } catch (err) {
      try {
        handleFirestoreError(err, editingIsNew ? OperationType.CREATE : OperationType.UPDATE, docPath);
      } catch (wrapped) {
        setErrorMsg(wrapped instanceof Error ? wrapped.message : 'Failed to save item.');
      }
    } finally {
      setSavingItem(false);
    }
  };

  const handleSaveTranslation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    setErrorMsg(null);
    setNotice(null);

    const cleanedOptions = translationDraft.options.map((o) => o.trim()).filter(Boolean);
    const cleanedKeywords = translationDraft.acceptedKeywords.map((k) => k.trim()).filter(Boolean);

    const normalized: ContentTranslationDoc = {
      ...translationDraft,
      locale: editingLocale,
      prompt: translationDraft.prompt.trim(),
      alternatePhrasing: translationDraft.alternatePhrasing?.trim() || undefined,
      options: cleanedOptions,
      answer: translationDraft.answer?.trim() || undefined,
      acceptedKeywords: cleanedKeywords,
      hint: translationDraft.hint?.trim() || undefined,
      culturalNote: translationDraft.culturalNote.trim(),
      riddleCall: translationDraft.riddleCall?.trim() || undefined,
      riddleResponse: translationDraft.riddleResponse?.trim() || undefined,
      pronunciationGuide: translationDraft.pronunciationGuide?.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };

    const errs = validateTranslationPayload(normalized, selectedRecord.item.correctOptionIndex);
    if (errs.length > 0) {
      setErrorMsg(errs[0]);
      return;
    }

    if (!canWriteFirestore || !firebaseUser) {
      setErrorMsg(
        `Translation validated for "${editingLocale}". Sign in with an allowlisted Google admin account to save to Firestore.`
      );
      return;
    }

    setSavingTranslation(true);
    const itemId = selectedRecord.item.id;
    const tPath = `content_items/${itemId}/translations/${editingLocale}`;

    try {
      const tRef = doc(db, 'content_items', itemId, 'translations', editingLocale);
      const tPayload = stripUndefined({
        ...normalized,
        translatorUid: normalized.translatorUid || firebaseUser.uid,
        reviewedByUid:
          normalized.translationStatus === 'verified' ||
          normalized.translationStatus === 'native_reviewed'
            ? firebaseUser.uid
            : normalized.reviewedByUid,
        updatedAt: serverTimestamp(),
      });
      await setDoc(tRef, tPayload);

      // Update availableLocales on parent item + bump version if locale newly added
      const nextLocales = Array.from(
        new Set([...selectedRecord.item.availableLocales, editingLocale])
      ).slice(0, CONTENT_SCHEMA_LIMITS.maxAvailableLocales);

      const nextVersion = selectedRecord.item.version + 1;
      await updateDoc(doc(db, 'content_items', itemId), {
        availableLocales: nextLocales,
        version: nextVersion,
        updatedByUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });

      const revId = `rev_${Date.now().toString(36)}`;
      await setDoc(doc(db, 'content_items', itemId, 'revisions', revId), {
        id: revId,
        version: nextVersion,
        changeType: 'edit_translation',
        locale: editingLocale,
        summary: `Saved ${editingLocale} translation (${normalized.translationStatus})`,
        editorUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
      });

      setNotice(`Saved ${editingLocale} translation for "${itemId}".`);
      await loadCatalog();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, tPath);
      } catch (wrapped) {
        setErrorMsg(wrapped instanceof Error ? wrapped.message : 'Failed to save translation.');
      }
    } finally {
      setSavingTranslation(false);
    }
  };

  const handleTransitionStatus = async (item: ContentItemDoc, nextStatus: ContentStatus) => {
    setErrorMsg(null);
    setNotice(null);

    if (!canWriteFirestore || !firebaseUser) {
      setErrorMsg('Sign in with an allowlisted Google admin account to change publish status.');
      return;
    }

    setStatusBusyId(item.id);
    const itemPath = `content_items/${item.id}`;
    const nextVersion = item.version + 1;

    try {
      const statusPayload: Record<string, unknown> = {
        status: nextStatus,
        version: nextVersion,
        updatedByUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      };
      if (nextStatus === 'published') {
        statusPayload.publishedAt = serverTimestamp();
      }

      await updateDoc(doc(db, 'content_items', item.id), statusPayload);

      const revId = `rev_${Date.now().toString(36)}`;
      await setDoc(doc(db, 'content_items', item.id, 'revisions', revId), {
        id: revId,
        version: nextVersion,
        changeType: nextStatus === 'archived' ? 'archive' : 'status_change',
        summary: `Status changed from ${item.status} to ${nextStatus}`,
        editorUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
      });

      setNotice(`Moved "${item.id}" to ${nextStatus} (v${nextVersion}).`);
      await loadCatalog();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, itemPath);
      } catch (wrapped) {
        setErrorMsg(wrapped instanceof Error ? wrapped.message : 'Status update failed.');
      }
    } finally {
      setStatusBusyId(null);
    }
  };

  const selectedResolvedPreview = useMemo(() => {
    if (!selectedRecord) return null;
    const simulatedMap: Record<string, ContentTranslationDoc> = {
      ...selectedRecord.translations,
    };
    if (translationDraft.prompt.trim().length > 0) {
      simulatedMap[editingLocale] = translationDraft;
    }
    return resolveLocalizedContent(selectedRecord.item, simulatedMap, localeFilter, 'en');
  }, [selectedRecord, translationDraft, editingLocale, localeFilter]);

  return (
    <div className="space-y-6">
      {/* Header & Access Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-accent">
            <Languages className="w-5 h-5" />
            <h1 className="text-2xl font-display text-fg">
              Multilingual Content Catalog
            </h1>
          </div>
          <p className="text-xs text-muted">
            Manage East African trivia, riddles, and icebreakers across{' '}
            {EAST_AFRICAN_LOCALES.length} locales including dedicated{' '}
            <strong className="text-fg">x-sheng</strong> with English notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadCatalog()}
            className="min-h-[44px] px-3.5 rounded-xl bg-panel text-xs font-semibold text-fg hover:border-accent/50 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreateItem}
            className="min-h-[44px] px-4 rounded-xl bg-gold text-ink text-xs font-bold hover:bg-gold-hi flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            New Content Item
          </button>
        </div>
      </div>

      {/* Mode Notice */}
      {source !== 'firestore_admin' && (
        <div className="p-4 rounded-2xl bg-panel flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Lock className="w-4 h-4 text-accent shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-xs">
              <p className="font-semibold text-fg">
                {source === 'firestore_public'
                  ? 'Viewing published Firestore items (read-only)'
                  : 'Previewing bundled catalog (read-only)'}
              </p>
              <p className="text-muted">
                Direct writes to <code>content_items</code>, <code>translations</code>, and{' '}
                <code>revisions</code> require a verified Google admin listed in{' '}
                <code>/admins/{'{uid}'}</code>. You can still test forms, validation, and{' '}
                <code>x-sheng</code> fallback chains here.
              </p>
            </div>
          </div>
          {!firebaseUser && (
            <button
              type="button"
              onClick={openAuthModal}
              className="min-h-[44px] px-4 rounded-xl bg-raised border border-accent/40 text-xs font-semibold text-accent shrink-0"
            >
              Sign in with Google
            </button>
          )}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-leaf/15 border border-good/45 text-xs text-fg flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-good shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-tomato/15 border border-bad/45 text-xs text-fg"
        >
          {errorMsg}
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-panel">
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <Database className="w-3.5 h-3.5 text-accent" />
            <span>Data Source</span>
          </div>
          <p className="text-lg font-bold text-fg mt-1">
            {source === 'firestore_admin'
              ? 'Firestore Admin'
              : source === 'firestore_public'
              ? 'Firestore Public'
              : 'Local Seed Preview'}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-panel">
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <BookOpen className="w-3.5 h-3.5 text-good" />
            <span>Loaded Items</span>
          </div>
          <p className="text-2xl font-bold font-mono-tabular text-fg mt-0.5">
            {records.length}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-panel">
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <Globe2 className="w-3.5 h-3.5 text-accent" />
            <span>Active Locales</span>
          </div>
          <p className="text-2xl font-bold font-mono-tabular text-fg mt-0.5">
            {EAST_AFRICAN_LOCALES.filter((l) => l.isActive).length}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-panel">
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <Layers className="w-3.5 h-3.5 text-good" />
            <span>Content Packs</span>
          </div>
          <p className="text-2xl font-bold font-mono-tabular text-fg mt-0.5">
            {packs.length}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-panel grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <select
          aria-label="Filter by content kind"
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as ContentKind | 'all')}
          className="min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg"
        >
          {KIND_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by workflow status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ContentStatus | 'all')}
          className="min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Preview display locale"
          value={localeFilter}
          onChange={(e) => setLocaleFilter(e.target.value)}
          className="min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg"
        >
          {EAST_AFRICAN_LOCALES.map((loc) => (
            <option key={loc.locale} value={loc.locale}>
              {loc.locale} — {loc.nameEn}
            </option>
          ))}
        </select>

        <input
          type="search"
          aria-label="Search multilingual catalog"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search id, prompt, tag..."
          className="min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg focus:outline-none focus:border-accent"
        />
      </div>

      {/* Main Split View: Catalog List + Translation Drawer */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className={`${selectedRecord ? 'lg:col-span-6' : 'lg:col-span-12'} space-y-3`}>
          {loading ? (
            <div className="p-8 rounded-2xl bg-panel text-sm text-muted">
              Loading multilingual catalog...
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="p-8 rounded-2xl bg-panel text-sm text-muted">
              No catalog items match your current filters.
            </div>
          ) : (
            filteredRecords.map((rec) => {
              const resolved = resolveLocalizedContent(
                rec.item,
                rec.translations,
                localeFilter,
                'en'
              );
              const isSelected = selectedRecordId === rec.item.id;
              return (
                <article
                  key={rec.item.id}
                  className={`p-4 rounded-2xl bg-panel border transition-colors space-y-3 ${
                    isSelected ? 'border-accent/60' : 'border-fg/10'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2 text-muted">
                      <span className="font-mono-tabular text-accent">{rec.item.id}</span>
                      <span>·</span>
                      <span className="uppercase">{rec.item.kind}</span>
                      <span>·</span>
                      <span>{rec.item.format.replace(/_/g, ' ')}</span>
                      <span>·</span>
                      <span>v{rec.item.version}</span>
                    </div>
                    <span
                      className={`font-semibold capitalize ${
                        rec.item.status === 'published'
                          ? 'text-good'
                          : rec.item.status === 'archived'
                          ? 'text-bad'
                          : 'text-accent'
                      }`}
                    >
                      {rec.item.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-fg">
                      {resolved?.primary.prompt ?? rec.item.canonicalPromptPreview}
                    </p>
                    {resolved?.isFallback && (
                      <p className="text-xs text-accent">
                        Fallback used: requested <code>{localeFilter}</code> → showing{' '}
                        <code>{resolved.resolvedLocale}</code>
                      </p>
                    )}
                    {resolved?.secondary && resolved.secondary.prompt !== resolved.primary.prompt && (
                      <p className="text-xs text-muted">
                        EN note: {resolved.secondary.prompt}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-fg/10">
                    <p className="text-xs text-muted">
                      Locales: {rec.item.availableLocales.join(', ')} · Easiness{' '}
                      {rec.item.easinessScore}/5
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRecordId(rec.item.id);
                          setEditingLocale(localeFilter);
                        }}
                        className="min-h-[40px] px-3 rounded-xl bg-raised border border-fg/15 text-xs font-semibold text-fg hover:border-accent/50 flex items-center gap-1.5"
                      >
                        <Languages className="w-3.5 h-3.5 text-accent" />
                        Translations
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditItem(rec.item)}
                        className="min-h-[40px] px-3 rounded-xl bg-well border border-fg/15 text-xs font-semibold text-muted hover:text-fg"
                      >
                        Edit Meta
                      </button>
                      {rec.item.status !== 'published' && (
                        <button
                          type="button"
                          disabled={statusBusyId === rec.item.id}
                          onClick={() => void handleTransitionStatus(rec.item, 'published')}
                          className="min-h-[40px] px-3 rounded-xl bg-leaf text-paper text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Publish
                        </button>
                      )}
                      {rec.item.status !== 'archived' && (
                        <button
                          type="button"
                          disabled={statusBusyId === rec.item.id}
                          onClick={() => void handleTransitionStatus(rec.item, 'archived')}
                          className="min-h-[40px] px-3 rounded-xl bg-tomato/15 border border-bad/40 text-fg text-xs font-semibold flex items-center gap-1 disabled:opacity-50"
                        >
                          <Archive className="w-3.5 h-3.5" />
                          Archive
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Translation Editor Drawer */}
        {selectedRecord && (
          <aside className="lg:col-span-6 p-5 rounded-2xl bg-panel space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-accent">Translation Editor</p>
                <h2 className="text-lg font-display text-fg">
                  {selectedRecord.item.id}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close translation editor"
                onClick={() => setSelectedRecordId(null)}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-well border border-fg/15 flex items-center justify-center text-muted hover:text-fg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="trans-locale-select" className="text-xs text-muted block">
                Target Locale
              </label>
              <select
                id="trans-locale-select"
                value={editingLocale}
                onChange={(e) => setEditingLocale(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg"
              >
                {EAST_AFRICAN_LOCALES.map((loc) => (
                  <option key={loc.locale} value={loc.locale}>
                    {loc.locale} — {loc.nameEn}{' '}
                    {selectedRecord.translations[loc.locale] ? '(saved)' : '(missing)'}
                  </option>
                ))}
              </select>
            </div>

            {/* Live Fallback Chain Preview */}
            {selectedResolvedPreview && (
              <div className="p-3 rounded-xl bg-well border border-fg/10 space-y-1 text-xs">
                <div className="flex items-center gap-1.5 text-good font-semibold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    Live fallback preview ({localeFilter} → {selectedResolvedPreview.resolvedLocale})
                  </span>
                </div>
                <p className="text-fg">{selectedResolvedPreview.primary.prompt}</p>
                {selectedResolvedPreview.primary.culturalNote && (
                  <p className="text-muted">
                    Note: {selectedResolvedPreview.primary.culturalNote}
                  </p>
                )}
              </div>
            )}

            <form onSubmit={(e) => void handleSaveTranslation(e)} className="space-y-3">
              <div>
                <label htmlFor="trans-prompt" className="text-xs text-muted block mb-1">
                  Localized Prompt ({translationDraft.prompt.length}/
                  {CONTENT_SCHEMA_LIMITS.promptMaxLength})
                </label>
                <textarea
                  id="trans-prompt"
                  rows={3}
                  required
                  value={translationDraft.prompt}
                  onChange={(e) =>
                    setTranslationDraft((prev) => ({ ...prev, prompt: e.target.value }))
                  }
                  className="w-full p-3 rounded-xl bg-well border border-fg/15 text-xs text-fg focus:outline-none focus:border-accent"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="trans-answer" className="text-xs text-muted block mb-1">
                    Answer
                  </label>
                  <input
                    id="trans-answer"
                    type="text"
                    value={translationDraft.answer ?? ''}
                    onChange={(e) =>
                      setTranslationDraft((prev) => ({ ...prev, answer: e.target.value }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg"
                  />
                </div>
                <div>
                  <label htmlFor="trans-status" className="text-xs text-muted block mb-1">
                    Review Status
                  </label>
                  <select
                    id="trans-status"
                    value={translationDraft.translationStatus}
                    onChange={(e) =>
                      setTranslationDraft((prev) => ({
                        ...prev,
                        translationStatus: e.target.value as TranslationStatus,
                      }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg"
                  >
                    {TRANSLATION_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="trans-options" className="text-xs text-muted block mb-1">
                  Options (one per line, max {CONTENT_SCHEMA_LIMITS.maxOptions})
                </label>
                <textarea
                  id="trans-options"
                  rows={3}
                  value={translationDraft.options.join('\n')}
                  onChange={(e) =>
                    setTranslationDraft((prev) => ({
                      ...prev,
                      options: e.target.value.split('\n'),
                    }))
                  }
                  className="w-full p-3 rounded-xl bg-well border border-fg/15 text-xs text-fg"
                />
              </div>

              <div>
                <label htmlFor="trans-note" className="text-xs text-muted block mb-1">
                  Cultural / English Note ({translationDraft.culturalNote.length}/
                  {CONTENT_SCHEMA_LIMITS.culturalNoteMaxLength})
                </label>
                <textarea
                  id="trans-note"
                  rows={2}
                  value={translationDraft.culturalNote}
                  onChange={(e) =>
                    setTranslationDraft((prev) => ({ ...prev, culturalNote: e.target.value }))
                  }
                  className="w-full p-3 rounded-xl bg-well border border-fg/15 text-xs text-fg"
                />
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-fg">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={translationDraft.containsSlang}
                    onChange={(e) =>
                      setTranslationDraft((prev) => ({ ...prev, containsSlang: e.target.checked }))
                    }
                    className="h-4 w-4 accent-gold"
                  />
                  <span>Contains Sheng / slang</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={translationDraft.regionSpecific}
                    onChange={(e) =>
                      setTranslationDraft((prev) => ({ ...prev, regionSpecific: e.target.checked }))
                    }
                    className="h-4 w-4 accent-good"
                  />
                  <span>Region-specific</span>
                </label>
              </div>

              {liveTranslationErrors.length > 0 && (
                <p className="text-xs text-bad" role="alert">
                  {liveTranslationErrors[0]}
                </p>
              )}

              <button
                type="submit"
                disabled={savingTranslation || liveTranslationErrors.length > 0}
                className="w-full min-h-[44px] rounded-xl bg-gold text-ink text-xs font-bold hover:bg-gold-hi disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                {savingTranslation
                  ? 'Saving Translation...'
                  : canWriteFirestore
                  ? `Save ${editingLocale} Translation`
                  : `Validate ${editingLocale} Draft`}
              </button>
            </form>
          </aside>
        )}
      </div>

      {/* Create/Edit ContentItem Modal */}
      {itemModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="item-modal-title"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-panel p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h2 id="item-modal-title" className="text-xl font-display text-fg">
                {editingIsNew ? 'New Multilingual Content Item' : `Edit ${itemDraft.id}`}
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setItemModalOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-well border border-fg/15 flex items-center justify-center text-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveItem(e)} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="item-id" className="text-xs text-muted block mb-1">
                    Item ID
                  </label>
                  <input
                    id="item-id"
                    type="text"
                    required
                    disabled={!editingIsNew}
                    value={itemDraft.id}
                    onChange={(e) => setItemDraft((prev) => ({ ...prev, id: e.target.value }))}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg disabled:opacity-60"
                  />
                </div>
                <div>
                  <label htmlFor="item-kind" className="text-xs text-muted block mb-1">
                    Kind
                  </label>
                  <select
                    id="item-kind"
                    disabled={!editingIsNew}
                    value={itemDraft.kind}
                    onChange={(e) => {
                      const nextKind = e.target.value as ContentKind;
                      setItemDraft((prev) => ({
                        ...prev,
                        kind: nextKind,
                        triviaMeta:
                          nextKind === 'trivia'
                            ? prev.triviaMeta ?? { answerType: 'multiple_choice' }
                            : undefined,
                        riddleMeta:
                          nextKind === 'riddle'
                            ? prev.riddleMeta ?? {
                                tradition: 'Swahili coast',
                                riddleType: 'kitendawili',
                                hasCallResponse: true,
                              }
                            : undefined,
                        icebreakerMeta:
                          nextKind === 'icebreaker'
                            ? prev.icebreakerMeta ?? {
                                subType: 'most_likely',
                                minPlayers: 2,
                                maxPlayers: 12,
                                estimatedSeconds: 45,
                                requiresPartnerSync: false,
                                followUpAllowed: true,
                              }
                            : undefined,
                      }));
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg disabled:opacity-60"
                  >
                    <option value="trivia">Trivia</option>
                    <option value="riddle">Riddle / Kitendawili</option>
                    <option value="icebreaker">Icebreaker</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="item-format" className="text-xs text-muted block mb-1">
                    Format
                  </label>
                  <select
                    id="item-format"
                    value={itemDraft.format}
                    onChange={(e) =>
                      setItemDraft((prev) => ({ ...prev, format: e.target.value as RoundFormat }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg"
                  >
                    {FORMAT_OPTIONS.map((f) => (
                      <option key={f} value={f}>
                        {f.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="item-tier" className="text-xs text-muted block mb-1">
                    Difficulty Tier
                  </label>
                  <select
                    id="item-tier"
                    value={itemDraft.tier}
                    onChange={(e) =>
                      setItemDraft((prev) => ({ ...prev, tier: e.target.value as DifficultyTier }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg"
                  >
                    <option value="rahisi">Rahisi (Easy)</option>
                    <option value="kati">Kati (Medium)</option>
                    <option value="ngumu">Ngumu (Hard)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="item-easiness" className="text-xs text-muted block mb-1">
                    Easiness (1–5)
                  </label>
                  <input
                    id="item-easiness"
                    type="number"
                    min={1}
                    max={5}
                    value={itemDraft.easinessScore}
                    onChange={(e) =>
                      setItemDraft((prev) => ({
                        ...prev,
                        easinessScore: Math.max(1, Math.min(5, Number(e.target.value) || 3)) as
                          | 1
                          | 2
                          | 3
                          | 4
                          | 5,
                      }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="item-preview" className="text-xs text-muted block mb-1">
                  Canonical Prompt Preview ({itemDraft.canonicalPromptPreview.length}/160)
                </label>
                <input
                  id="item-preview"
                  type="text"
                  required
                  maxLength={160}
                  value={itemDraft.canonicalPromptPreview}
                  onChange={(e) =>
                    setItemDraft((prev) => ({ ...prev, canonicalPromptPreview: e.target.value }))
                  }
                  placeholder="Short preview for catalog list & moderation..."
                  className="w-full min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="item-answer" className="text-xs text-muted block mb-1">
                    Canonical Answer Preview (max 80)
                  </label>
                  <input
                    id="item-answer"
                    type="text"
                    maxLength={80}
                    value={itemDraft.canonicalAnswerPreview ?? ''}
                    onChange={(e) =>
                      setItemDraft((prev) => ({ ...prev, canonicalAnswerPreview: e.target.value }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg"
                  />
                </div>
                <div>
                  <label htmlFor="item-correct-idx" className="text-xs text-muted block mb-1">
                    Correct Option Index (-1 for open)
                  </label>
                  <input
                    id="item-correct-idx"
                    type="number"
                    min={-1}
                    max={5}
                    value={itemDraft.correctOptionIndex}
                    onChange={(e) =>
                      setItemDraft((prev) => ({
                        ...prev,
                        correctOptionIndex: Math.max(-1, Math.min(5, Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="item-countries" className="text-xs text-muted block mb-1">
                    Country Codes (comma-separated ISO-2)
                  </label>
                  <input
                    id="item-countries"
                    type="text"
                    value={itemDraft.countryCodes.join(', ')}
                    onChange={(e) =>
                      setItemDraft((prev) => ({
                        ...prev,
                        countryCodes: e.target.value
                          .split(',')
                          .map((c) => c.trim().toUpperCase())
                          .filter(Boolean)
                          .slice(0, CONTENT_SCHEMA_LIMITS.maxCountryCodes),
                      }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg"
                  />
                </div>
                <div>
                  <label htmlFor="item-tags" className="text-xs text-muted block mb-1">
                    Tags (comma-separated)
                  </label>
                  <input
                    id="item-tags"
                    type="text"
                    value={itemDraft.tags.join(', ')}
                    onChange={(e) =>
                      setItemDraft((prev) => ({
                        ...prev,
                        tags: e.target.value
                          .split(',')
                          .map((t) => t.trim())
                          .filter(Boolean)
                          .slice(0, CONTENT_SCHEMA_LIMITS.maxTags),
                      }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-well border border-fg/15 text-xs text-fg"
                  />
                </div>
              </div>

              {liveItemErrors.length > 0 && (
                <p className="text-xs text-bad" role="alert">
                  {liveItemErrors[0]}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setItemModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-well border border-fg/15 text-xs font-semibold text-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingItem || liveItemErrors.length > 0}
                  className="min-h-[44px] px-5 rounded-xl bg-gold text-ink text-xs font-bold hover:bg-gold-hi disabled:opacity-50"
                >
                  {savingItem
                    ? 'Saving...'
                    : canWriteFirestore
                    ? editingIsNew
                      ? 'Create Draft Item'
                      : 'Save Metadata'
                    : 'Validate Draft'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
