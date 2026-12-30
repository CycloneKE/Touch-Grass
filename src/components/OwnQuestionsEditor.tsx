import { useState, type ReactNode } from 'react';
import { Plus, Trash2 } from './icons';
import {
  cleanOwnQuestion,
  OWN_ANSWER_MAX,
  OWN_NAME_MAX,
  OWN_PROMPT_MAX,
  OWN_QUESTIONS_MAX,
  ownQuestionProblem,
  type OwnCategory,
  type OwnQuestion,
} from '../shared/ownQuestions';
import { isRudeName, RUDE_NAME_MESSAGE } from '../shared/rudeWords';

interface OwnQuestionsEditorProps {
  title: string;
  value: OwnCategory;
  onChange: (next: OwnCategory) => void;
  /** Buttons under the list, such as "Send to the TV". Hidden while a question is being written. */
  footer: ReactNode;
}

const FIELD =
  'mt-1.5 w-full min-h-[3.1rem] px-3 py-2 rounded-lg bg-well border-2 border-muted text-lg font-medium';

const BLANK = { prompt: '', answer: '', wrong: ['', '', ''] };

/** Writing questions, one at a time: a list, and a form for the question being written. */
export function OwnQuestionsEditor({ title, value, onChange, footer }: OwnQuestionsEditorProps) {
  /** The question on the form: its place in the list, or the end of the list for a new one. */
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<OwnQuestion>(BLANK);
  const [problem, setProblem] = useState<string | null>(null);

  const open = (index: number) => {
    const q = value.questions[index];
    setForm(q ? { ...q, wrong: [0, 1, 2].map((i) => q.wrong[i] ?? '') } : BLANK);
    setEditing(index);
    setProblem(null);
    window.scrollTo({ top: 0 });
  };
  const change = (patch: Partial<OwnQuestion>) => {
    setForm((f) => ({ ...f, ...patch }));
    setProblem(null);
  };
  const keep = () => {
    const question = cleanOwnQuestion(form);
    const found = ownQuestionProblem(question);
    if (found || editing === null) {
      setProblem(found);
      return;
    }
    const questions = [...value.questions];
    questions[editing] = question;
    onChange({ ...value, questions });
    setEditing(null);
  };

  if (editing !== null) {
    return (
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          keep();
        }}
      >
        <h1 className="text-3xl font-display leading-tight">
          {editing < value.questions.length ? 'Change question' : 'New question'}
        </h1>
        <label className="block text-lg font-bold">
          Question
          <textarea
            value={form.prompt}
            maxLength={OWN_PROMPT_MAX}
            rows={3}
            autoFocus
            onChange={(e) => change({ prompt: e.target.value })}
            className={`${FIELD} resize-none`}
          />
        </label>
        <label className="block text-lg font-bold">
          Right answer
          <input
            type="text"
            value={form.answer}
            maxLength={OWN_ANSWER_MAX}
            autoComplete="off"
            onChange={(e) => change({ answer: e.target.value })}
            className={FIELD}
          />
        </label>
        <fieldset className="bg-panel rounded-xl p-4 space-y-4">
          <legend className="sr-only">Wrong answers</legend>
          <p className="text-base leading-snug">
            Write one to three wrong answers. Keep them close to the right one, so people argue.
          </p>
          {form.wrong.map((wrong, i) => (
            <label key={i} className="block text-lg font-bold">
              Wrong answer {i + 1}
              <input
                type="text"
                value={wrong}
                maxLength={OWN_ANSWER_MAX}
                autoComplete="off"
                onChange={(e) => change({ wrong: form.wrong.map((w, j) => (j === i ? e.target.value : w)) })}
                className={FIELD}
              />
            </label>
          ))}
        </fieldset>
        {problem && <p role="alert" className="text-lg font-bold text-bad">{problem}</p>}
        <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3">
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="min-h-[3.6rem] rounded-xl bg-raised text-lg font-bold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[3.6rem] rounded-xl bg-gold text-ink text-xl font-bold cursor-pointer"
          >
            Keep question
          </button>
        </div>
      </form>
    );
  }

  const full = value.questions.length >= OWN_QUESTIONS_MAX;
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-display leading-tight">{title}</h1>
      <label className="block text-lg font-bold">
        Name of your category
        <input
          type="text"
          value={value.name}
          maxLength={OWN_NAME_MAX}
          autoComplete="off"
          placeholder="For example: The Family"
          onChange={(e) => onChange({ ...value, name: e.target.value })}
          className={FIELD}
        />
      </label>
      {isRudeName(value.name) && <p role="alert" className="text-lg font-bold text-bad">{RUDE_NAME_MESSAGE}</p>}
      {value.questions.length > 0 && (
        <ol className="space-y-3">
          {value.questions.map((q, i) => (
            <li key={`${i}-${q.prompt}`} className="bg-panel rounded-xl flex items-stretch">
              <button
                type="button"
                onClick={() => open(i)}
                className="flex-1 min-w-0 p-4 text-left cursor-pointer"
              >
                <span className="block text-lg font-bold leading-snug break-words">{q.prompt}</span>
                <span className="block mt-1 text-base text-good font-bold break-words">{q.answer}</span>
              </button>
              <button
                type="button"
                aria-label={`Remove question ${i + 1}`}
                onClick={() => onChange({ ...value, questions: value.questions.filter((_, j) => j !== i) })}
                className="min-w-[3.4rem] flex items-center justify-center text-bad cursor-pointer"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </li>
          ))}
        </ol>
      )}
      {full ? (
        <p className="text-base text-soft">That is {OWN_QUESTIONS_MAX} questions, the most one event can hold.</p>
      ) : (
        <button
          type="button"
          onClick={() => open(value.questions.length)}
          className="w-full min-h-[3.4rem] rounded-xl bg-raised text-lg font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          Add a question
        </button>
      )}
      {footer}
    </div>
  );
}
