import { cert, getApp, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import type { DayTotals, WeeklyPlayer } from './weeklyPlayers.ts';
import type { HostAccount } from './hostAccounts.ts';
import type { GroupRecord, SeasonRecord } from './groups.ts';
import type { PaymentRecord } from './mpesa.ts';
import type { QuestionTotals } from '../shared/questionRating.ts';
import type {
  CommunityRiddleRecord,
  ContributorProfile,
  CountyFactItem,
  QuestionReportRecord,
  SongCatalogItem,
} from '../shared/types.ts';

const TARGET_PROJECT_ID = 'touch-grass-cddd5';

export type FirestorePersistenceState =
  | 'uninitialized'
  | 'connected'
  | 'missing_secret'
  | 'invalid_secret'
  | 'unreachable';

const COLLECTIONS = {
  riddles: 'community_riddles',
  contributors: 'contributors',
  reports: 'question_reports',
  songs: 'songs',
  countyFacts: 'county_facts',
  /** The board that the weekly one replaced. Only ever emptied. */
  oldDailyBoard: 'daily_leaderboard',
  weeklyPlayers: 'weekly_players',
  dayTotals: 'daily_totals',
  hostAccounts: 'host_accounts',
  payments: 'mpesa_payments',
  questionTotals: 'question_totals',
  groups: 'groups',
  groupSeasons: 'group_seasons',
  meta: 'system_meta',
} as const;

const SEED_DOC_ID = 'catalog_seed';

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

function parseServiceAccountFromEnv(): ServiceAccount | null {
  const raw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? '').trim();
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.client_email !== 'string' ||
      typeof parsed.private_key !== 'string'
    ) {
      return null;
    }
    return parsed as unknown as ServiceAccount;
  } catch {
    return null;
  }
}

export class FirestoreStore {
  private db: Firestore | null = null;
  private status: FirestorePersistenceState = 'uninitialized';

  public getStatus(): {
    status: FirestorePersistenceState;
    connected: boolean;
    mode: 'Connected' | 'Fallback';
  } {
    const connected = this.status === 'connected';
    return {
      status: this.status,
      connected,
      mode: connected ? 'Connected' : 'Fallback',
    };
  }

  private initDb(): Firestore | null {
    if (this.db) return this.db;

    const rawSecret = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? '').trim();
    if (!rawSecret) {
      this.status = 'missing_secret';
      console.warn(
        '[FirestoreStore] FIREBASE_SERVICE_ACCOUNT_JSON is not set. Running in in-memory Fallback mode.'
      );
      return null;
    }

    const serviceAccount = parseServiceAccountFromEnv();
    if (!serviceAccount) {
      this.status = 'invalid_secret';
      console.warn(
        '[FirestoreStore] FIREBASE_SERVICE_ACCOUNT_JSON is not valid service account JSON. Running in in-memory Fallback mode.'
      );
      return null;
    }

    try {
      const app = getApps().length
        ? getApp()
        : initializeApp({
            credential: cert(serviceAccount),
            projectId: TARGET_PROJECT_ID,
          });

      // Uses the (default) Firestore database on touch-grass-cddd5
      this.db = getFirestore(app);
      return this.db;
    } catch {
      this.status = 'unreachable';
      console.warn(
        '[FirestoreStore] Could not initialize Firebase Admin SDK for touch-grass-cddd5. Running in in-memory Fallback mode.'
      );
      return null;
    }
  }

  private handleError(operation: string) {
    this.status = 'unreachable';
    console.warn(
      `[FirestoreStore] ${operation} failed — Firestore unreachable. Running in in-memory Fallback mode.`
    );
  }

  private async commitInBatches(
    db: Firestore,
    writes: Array<{ collection: string; id: string; data: Record<string, unknown> }>
  ) {
    const CHUNK_SIZE = 350;
    for (let i = 0; i < writes.length; i += CHUNK_SIZE) {
      const batch = db.batch();
      const slice = writes.slice(i, i + CHUNK_SIZE);
      for (const item of slice) {
        const ref = db.collection(item.collection).doc(item.id);
        batch.set(ref, stripUndefined(item.data));
      }
      await batch.commit();
    }
  }

  public async bootstrapAndSeed(seedData: {
    songs: SongCatalogItem[];
    countyFacts: CountyFactItem[];
    communityRiddles: CommunityRiddleRecord[];
    contributors: ContributorProfile[];
    questionReports: QuestionReportRecord[];
  }): Promise<{
    songs?: SongCatalogItem[];
    countyFacts?: CountyFactItem[];
    communityRiddles?: CommunityRiddleRecord[];
    contributors?: ContributorProfile[];
    questionReports?: QuestionReportRecord[];
  } | null> {
    const db = this.initDb();
    if (!db) return null;

    try {
      const seedRef = db.collection(COLLECTIONS.meta).doc(SEED_DOC_ID);
      const seedSnap = await seedRef.get();

      if (seedSnap.exists && seedSnap.data()?.seeded === true) {
        const [songsSnap, factsSnap, riddlesSnap, contribSnap, reportsSnap] =
          await Promise.all([
            db.collection(COLLECTIONS.songs).get(),
            db.collection(COLLECTIONS.countyFacts).get(),
            db.collection(COLLECTIONS.riddles).get(),
            db.collection(COLLECTIONS.contributors).get(),
            db.collection(COLLECTIONS.reports).get(),
          ]);

        this.status = 'connected';
        const songs = songsSnap.docs.map((d) => d.data() as SongCatalogItem);
        const countyFacts = factsSnap.docs.map((d) => d.data() as CountyFactItem);
        const communityRiddles = riddlesSnap.docs
          .map((d) => d.data() as CommunityRiddleRecord)
          .sort((a, b) => b.createdAt - a.createdAt);
        const contributors = contribSnap.docs.map((d) => d.data() as ContributorProfile);
        const questionReports = reportsSnap.docs
          .map((d) => d.data() as QuestionReportRecord)
          .sort((a, b) => b.createdAt - a.createdAt);

        console.log(
          `[FirestoreStore] Connected to touch-grass-cddd5 (default) and loaded ${songs.length} songs, ${countyFacts.length} county facts, ${communityRiddles.length} riddles, ${contributors.length} contributors, ${questionReports.length} reports.`
        );

        return {
          songs: songs.length > 0 ? songs : undefined,
          countyFacts: countyFacts.length > 0 ? countyFacts : undefined,
          communityRiddles: communityRiddles.length > 0 ? communityRiddles : undefined,
          contributors: contributors.length > 0 ? contributors : undefined,
          questionReports,
        };
      }

      // First run only: seed Firestore from bundled catalogue files
      const writes: Array<{ collection: string; id: string; data: Record<string, unknown> }> = [
        ...seedData.songs.map((s) => ({
          collection: COLLECTIONS.songs,
          id: s.id,
          data: { ...s },
        })),
        ...seedData.countyFacts.map((f) => ({
          collection: COLLECTIONS.countyFacts,
          id: f.id,
          data: { ...f },
        })),
        ...seedData.communityRiddles.map((r) => ({
          collection: COLLECTIONS.riddles,
          id: r.id,
          data: { ...r },
        })),
        ...seedData.contributors.map((c) => ({
          collection: COLLECTIONS.contributors,
          id: c.id,
          data: { ...c },
        })),
        ...seedData.questionReports.map((rep) => ({
          collection: COLLECTIONS.reports,
          id: rep.id,
          data: { ...rep },
        })),
      ];

      await this.commitInBatches(db, writes);
      await seedRef.set({
        seeded: true,
        seededAt: Date.now(),
        songsCount: seedData.songs.length,
        countyFactsCount: seedData.countyFacts.length,
        riddlesCount: seedData.communityRiddles.length,
      });

      this.status = 'connected';
      console.log(
        `[FirestoreStore] Connected to touch-grass-cddd5 (default) and seeded ${seedData.songs.length} songs, ${seedData.countyFacts.length} county facts, ${seedData.communityRiddles.length} riddles.`
      );
      return null;
    } catch {
      this.handleError('bootstrapAndSeed');
      return null;
    }
  }

  public async saveCommunityRiddle(record: CommunityRiddleRecord): Promise<void> {
    if (!this.db) return;
    try {
      await this.db
        .collection(COLLECTIONS.riddles)
        .doc(record.id)
        .set(stripUndefined({ ...record }));
      this.status = 'connected';
    } catch {
      this.handleError('saveCommunityRiddle');
    }
  }

  public async saveContributor(profile: ContributorProfile): Promise<void> {
    if (!this.db) return;
    try {
      await this.db
        .collection(COLLECTIONS.contributors)
        .doc(profile.id)
        .set(stripUndefined({ ...profile }));
      this.status = 'connected';
    } catch {
      this.handleError('saveContributor');
    }
  }

  public async saveQuestionReport(report: QuestionReportRecord): Promise<void> {
    if (!this.db) return;
    try {
      await this.db
        .collection(COLLECTIONS.reports)
        .doc(report.id)
        .set(stripUndefined({ ...report }));
      this.status = 'connected';
    } catch {
      this.handleError('saveQuestionReport');
    }
  }

  public async saveSong(song: SongCatalogItem): Promise<void> {
    if (!this.db) return;
    try {
      await this.db
        .collection(COLLECTIONS.songs)
        .doc(song.id)
        .set(stripUndefined({ ...song }));
      this.status = 'connected';
    } catch {
      this.handleError('saveSong');
    }
  }

  public async saveCountyFact(fact: CountyFactItem): Promise<void> {
    if (!this.db) return;
    try {
      await this.db
        .collection(COLLECTIONS.countyFacts)
        .doc(fact.id)
        .set(stripUndefined({ ...fact }));
      this.status = 'connected';
    } catch {
      this.handleError('saveCountyFact');
    }
  }

  /** The weekly board: this week's nicknames and points, and each day's totals. */
  public async loadWeekly(): Promise<{ players: unknown[]; totals: unknown[] } | null> {
    const db = this.initDb();
    if (!db) return null;
    try {
      const [players, totals, old] = await Promise.all([
        db.collection(COLLECTIONS.weeklyPlayers).get(),
        db.collection(COLLECTIONS.dayTotals).get(),
        db.collection(COLLECTIONS.oldDailyBoard).get(),
      ]);
      await Promise.all(old.docs.map((d) => d.ref.delete()));
      this.status = 'connected';
      return { players: players.docs.map((d) => d.data()), totals: totals.docs.map((d) => d.data()) };
    } catch {
      this.handleError('loadWeekly');
      return null;
    }
  }

  public saveWeeklyPlayer(player: WeeklyPlayer): Promise<boolean> {
    return this.write('saveWeeklyPlayer', COLLECTIONS.weeklyPlayers, player.id, { ...player });
  }

  public deleteWeeklyPlayer(id: string): Promise<boolean> {
    return this.write('deleteWeeklyPlayer', COLLECTIONS.weeklyPlayers, id, null);
  }

  public saveDayTotals(totals: DayTotals): Promise<boolean> {
    return this.write('saveDayTotals', COLLECTIONS.dayTotals, totals.day, { ...totals });
  }

  public deleteDayTotals(day: string): Promise<boolean> {
    return this.write('deleteDayTotals', COLLECTIONS.dayTotals, day, null);
  }

  /** Saves a document, or deletes it when `data` is null. False when nothing was done. */
  private async write(action: string, collection: string, id: string, data: Record<string, unknown> | null): Promise<boolean> {
    if (!this.db) return false;
    try {
      const doc = this.db.collection(collection).doc(id);
      await (data ? doc.set(data) : doc.delete());
      this.status = 'connected';
      return true;
    } catch {
      this.handleError(action);
      return false;
    }
  }
  /** Host accounts (who has which pass). Read and written by the server only. */
  public async loadHostAccounts(): Promise<HostAccount[] | null> {
    const db = this.initDb();
    if (!db) return null;
    try {
      const snap = await db.collection(COLLECTIONS.hostAccounts).get();
      this.status = 'connected';
      return snap.docs.map((d) => d.data() as HostAccount);
    } catch {
      this.handleError('loadHostAccounts');
      return null;
    }
  }

  public async saveHostAccount(account: HostAccount): Promise<void> {
    if (!this.db) return;
    try {
      await this.db
        .collection(COLLECTIONS.hostAccounts)
        .doc(account.id)
        .set(stripUndefined({ ...account }));
      this.status = 'connected';
    } catch {
      this.handleError('saveHostAccount');
    }
  }

  /** How often each question was answered right. Totals only, nothing about players. */
  public async loadQuestionTotals(): Promise<unknown[] | null> {
    const db = this.initDb();
    if (!db) return null;
    try {
      const snap = await db.collection(COLLECTIONS.questionTotals).get();
      this.status = 'connected';
      return snap.docs.map((d) => d.data());
    } catch {
      this.handleError('loadQuestionTotals');
      return null;
    }
  }

  public async saveQuestionTotals(rows: QuestionTotals[]): Promise<boolean> {
    if (!this.db) return false;
    try {
      await this.commitInBatches(
        this.db,
        rows.map((row) => ({ collection: COLLECTIONS.questionTotals, id: row.id, data: { ...row } }))
      );
      this.status = 'connected';
      return true;
    } catch {
      this.handleError('saveQuestionTotals');
      return false;
    }
  }

  /** Group boards: a name and its results, nothing about players. */
  public async loadGroups(): Promise<unknown[] | null> {
    const db = this.initDb();
    if (!db) return null;
    try {
      const snap = await db.collection(COLLECTIONS.groups).get();
      this.status = 'connected';
      return snap.docs.map((d) => d.data());
    } catch {
      this.handleError('loadGroups');
      return null;
    }
  }

  public async saveGroup(group: GroupRecord): Promise<boolean> {
    if (!this.db) return false;
    try {
      await this.db.collection(COLLECTIONS.groups).doc(group.id).set({ ...group });
      this.status = 'connected';
      return true;
    } catch {
      this.handleError('saveGroup');
      return false;
    }
  }

  public async deleteGroup(id: string): Promise<boolean> {
    if (!this.db) return false;
    try {
      await this.db.collection(COLLECTIONS.groups).doc(id).delete();
      this.status = 'connected';
      return true;
    } catch {
      this.handleError('deleteGroup');
      return false;
    }
  }

  /** The champions of each finished month. */
  public async loadSeasons(): Promise<unknown[] | null> {
    const db = this.initDb();
    if (!db) return null;
    try {
      const snap = await db.collection(COLLECTIONS.groupSeasons).get();
      this.status = 'connected';
      return snap.docs.map((d) => d.data());
    } catch {
      this.handleError('loadSeasons');
      return null;
    }
  }

  public async saveSeason(season: SeasonRecord): Promise<boolean> {
    if (!this.db) return false;
    try {
      await this.db.collection(COLLECTIONS.groupSeasons).doc(season.month).set({ ...season });
      this.status = 'connected';
      return true;
    } catch {
      this.handleError('saveSeason');
      return false;
    }
  }

  public async loadPayments(): Promise<PaymentRecord[] | null> {
    const db = this.initDb();
    if (!db) return null;
    try {
      const snap = await db.collection(COLLECTIONS.payments).get();
      this.status = 'connected';
      return snap.docs.map((d) => d.data() as PaymentRecord);
    } catch {
      this.handleError('loadPayments');
      return null;
    }
  }

  public async savePayment(record: PaymentRecord): Promise<void> {
    if (!this.db) return;
    try {
      // Safaricom's ids contain only letters, digits and "_" / "-", so they are safe document ids.
      await this.db
        .collection(COLLECTIONS.payments)
        .doc(record.id.replace(/[^A-Za-z0-9_-]/g, '_'))
        .set(stripUndefined({ ...record }));
      this.status = 'connected';
    } catch {
      this.handleError('savePayment');
    }
  }

  /**
   * Checks a Google (Firebase) sign-in proof sent by the browser. Returns the
   * signed-in person, or null if the proof is missing, expired or fake, or if the
   * server has no Firebase credentials.
   */
  public async verifySignInToken(
    idToken: string
  ): Promise<{ uid: string; name: string | null; email: string | null } | null> {
    if (!idToken || !this.initDb()) return null;
    try {
      const decoded = await getAuth(getApp()).verifyIdToken(idToken);
      return {
        uid: decoded.uid,
        name: typeof decoded.name === 'string' ? decoded.name : null,
        email: typeof decoded.email === 'string' ? decoded.email : null,
      };
    } catch {
      return null;
    }
  }
}
