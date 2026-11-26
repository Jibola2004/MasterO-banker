'use client';

import { useState, useTransition } from 'react';
import { useForm, useFieldArray, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Hash, Plus, X } from 'lucide-react';
import {
  QuestionSubmissionSchema,
  type QuestionSubmissionInput,
} from '@/core/schemas/question.schema';
import {
  createQuestionAction,
  editQuestionAction,
} from '@/app/(dashboard)/questions/actions';
import { RichTextEditor } from '@/components/editor/rich-text-editor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';

interface TagNode {
  id: string;
  name: string;
}

interface SubTopicNode {
  id: string;
  name: string;
  tags: TagNode[];
}

interface TopicNode {
  id: string;
  name: string;
  sub_topics: SubTopicNode[];
}

interface SectionNode {
  id: string;
  name: string;
  topics: TopicNode[];
}

export interface SubjectCurriculumTree {
  id: string;
  name: string;
  sections: SectionNode[];
}

interface QuestionFormValues {
  type: 'mcq' | 'true_false' | 'short_answer' | 'theory';
  subjectId: string;
  sectionId?: string;
  topicId?: string;
  subTopicId?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  tags: string[];
  timeLimitSeconds: number;
  explanation: string;
  content: string;
  options: { id: string; text: string; isCorrect: boolean }[];
  correctAnswer?: boolean;
  acceptableAnswers: { value: string }[];
  caseSensitive?: boolean;
  markingPoints?: { value: string }[];
  modelAnswer?: string;
  wordLimit?: number;
}

interface QuestionFormProps {
  curriculum: SubjectCurriculumTree[];
  initialData?: any;
  existingId?: string | null;
}

const DEFAULT_VALUES: QuestionFormValues = {
  type: 'mcq',
  subjectId: '',
  sectionId: '',
  topicId: '',
  subTopicId: '',
  difficulty: 'medium',
  tags: [],
  timeLimitSeconds: 60,
  explanation: '',
  content: '',
  options: [
    { id: 'A', text: '', isCorrect: true },
    { id: 'B', text: '', isCorrect: false },
  ],
  acceptableAnswers: [{ value: '' }],
  markingPoints: [{ value: '' }],
  modelAnswer: '',
  wordLimit: undefined,
  correctAnswer: true,
};

export function QuestionForm({
  curriculum,
  initialData,
  existingId,
}: QuestionFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [editorResetKey, setEditorResetKey] = useState(0);
  const [customTagInput, setCustomTagInput] = useState('');
  const [isPending, startTransition] = useTransition();

  const form = useForm<QuestionFormValues>({
    resolver: zodResolver(QuestionSubmissionSchema) as any,
    defaultValues: initialData
      ? {
          ...DEFAULT_VALUES,
          ...initialData,
          sectionId: initialData.sectionId || '',
          topicId: initialData.topicId || '',
          subTopicId: initialData.subTopicId || '',
          timeLimitSeconds: initialData.timeLimitSeconds ?? 60,
          explanation: initialData.explanation || '',
          acceptableAnswers:
            Array.isArray(initialData.acceptableAnswers) &&
            initialData.acceptableAnswers.length > 0
              ? initialData.acceptableAnswers.map((a: any) =>
                  typeof a === 'string' ? { value: a } : a
                )
              : [{ value: '' }],
          markingPoints:
            Array.isArray(initialData.markingPoints) &&
            initialData.markingPoints.length > 0
              ? initialData.markingPoints.map((p: any) =>
                  typeof p === 'string' ? { value: p } : p
                )
              : [{ value: '' }],
          modelAnswer: initialData.modelAnswer || '',
          wordLimit: initialData.wordLimit ?? undefined,
        }
      : DEFAULT_VALUES,
  });

  const selectedType = useWatch({ control: form.control, name: 'type' });
  const watchedSubjectId = useWatch({ control: form.control, name: 'subjectId' });
  const watchedSectionId = useWatch({ control: form.control, name: 'sectionId' });
  const watchedTopicId = useWatch({ control: form.control, name: 'topicId' });
  const watchedSubTopicId = useWatch({ control: form.control, name: 'subTopicId' });
  const watchedTags = useWatch({ control: form.control, name: 'tags' }) || [];

  // Derive cascading taxonomy arrays
  const selectedSubject = curriculum.find((s) => s.id === watchedSubjectId);
  const availableSections = selectedSubject?.sections || [];

  const selectedSection = availableSections.find(
    (sec) => sec.id === watchedSectionId
  );
  const availableTopics = selectedSection?.topics || [];

  const selectedTopic = availableTopics.find((top) => top.id === watchedTopicId);
  const availableSubTopics = selectedTopic?.sub_topics || [];

  const selectedSubTopic = availableSubTopics.find(
    (sub) => sub.id === watchedSubTopicId
  );
  const suggestedTags = selectedSubTopic?.tags || [];

  const {
    fields: mcqFields,
    append: appendMcq,
    remove: removeMcq,
  } = useFieldArray({
    control: form.control,
    name: 'options',
  });

  const {
    fields: mpFields,
    append: appendMp,
    remove: removeMp,
  } = useFieldArray({
    control: form.control,
    name: 'markingPoints',
  });

  const {
    fields: saFields,
    append: appendSa,
    remove: removeSa,
  } = useFieldArray({
    control: form.control,
    name: 'acceptableAnswers',
  });

  const handleAddCustomTag = () => {
    const clean = customTagInput.replace(/^#/, '').trim().toLowerCase();
    if (!clean) return;
    if (!watchedTags.includes(clean)) {
      form.setValue('tags', [...watchedTags, clean]);
    }
    setCustomTagInput('');
  };

  const onSubmit = (data: QuestionFormValues) => {
    setError(null);
    setSuccessMsg(null);

    startTransition(async () => {
      // Convert empty strings on optional UUID fields to undefined so Zod .uuid().optional() passes cleanly
      const formattedData = {
        ...data,
        sectionId: data.sectionId || undefined,
        topicId: data.topicId || undefined,
        subTopicId: data.subTopicId || undefined,
        timeLimitSeconds: Number(data.timeLimitSeconds) || 60,
        explanation: data.explanation || '',
        acceptableAnswers: data.acceptableAnswers?.map((a) => a.value) || [],
        markingPoints:
          data.markingPoints?.map((p) => p.value.trim()).filter(Boolean) || [],
        modelAnswer: data.modelAnswer || '',
        wordLimit: data.wordLimit ? Number(data.wordLimit) : undefined,
      };

      const result = existingId
        ? await editQuestionAction(
            existingId,
            formattedData as QuestionSubmissionInput
          )
        : await createQuestionAction(formattedData as QuestionSubmissionInput);

      if (!result.success) {
        setError(result.error);
      } else {
        setSuccessMsg(result.message || 'Question successfully saved.');
        if (!existingId) {
          form.reset(DEFAULT_VALUES);
          setCustomTagInput('');
          setEditorResetKey((prev) => prev + 1);
        }
      }
    });
  };

  return (
    <div className="rounded-xl border bg-white p-8 shadow-sm">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          {error && (
            <div className="rounded-md bg-red-50 p-4 text-sm text-red-600">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="rounded-md bg-green-50 p-4 text-sm text-green-600">
              {successMsg}
            </div>
          )}

          {/* 1A. Cascading Curriculum Taxonomy (Subject -> Section -> Topic -> Subtopic) */}
          <div className="space-y-4 rounded-lg border border-gray-200 bg-gray-50/60 p-5">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-700">
              Curriculum Classification
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* Subject */}
              <FormField
                control={form.control}
                name="subjectId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subject *</FormLabel>
                    <FormControl>
                      <select
                        className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                        disabled={isPending}
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          form.setValue('sectionId', '');
                          form.setValue('topicId', '');
                          form.setValue('subTopicId', '');
                        }}
                      >
                        <option value="" disabled>
                          Select a subject...
                        </option>
                        {curriculum.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Section */}
              <FormField
                control={form.control}
                name="sectionId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Section</FormLabel>
                    <FormControl>
                      <select
                        className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100 disabled:opacity-60"
                        disabled={
                          isPending ||
                          !watchedSubjectId ||
                          availableSections.length === 0
                        }
                        {...field}
                        value={field.value || ''}
                        onChange={(e) => {
                          field.onChange(e);
                          form.setValue('topicId', '');
                          form.setValue('subTopicId', '');
                        }}
                      >
                        <option value="">
                          {!watchedSubjectId
                            ? 'Select subject first'
                            : availableSections.length === 0
                              ? 'No sections available'
                              : 'Select section...'}
                        </option>
                        {availableSections.map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            {sec.name}
                          </option>
                        ))}
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Topic */}
              <FormField
                control={form.control}
                name="topicId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Topic</FormLabel>
                    <FormControl>
                      <select
                        className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100 disabled:opacity-60"
                        disabled={
                          isPending ||
                          !watchedSectionId ||
                          availableTopics.length === 0
                        }
                        {...field}
                        value={field.value || ''}
                        onChange={(e) => {
                          field.onChange(e);
                          form.setValue('subTopicId', '');
                        }}
                      >
                        <option value="">
                          {!watchedSectionId
                            ? 'Select section first'
                            : availableTopics.length === 0
                              ? 'No topics available'
                              : 'Select topic...'}
                        </option>
                        {availableTopics.map((top) => (
                          <option key={top.id} value={top.id}>
                            {top.name}
                          </option>
                        ))}
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Subtopic (Auto-populates linked tags on selection) */}
              <FormField
                control={form.control}
                name="subTopicId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subtopic</FormLabel>
                    <FormControl>
                      <select
                        className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100 disabled:opacity-60"
                        disabled={
                          isPending ||
                          !watchedTopicId ||
                          availableSubTopics.length === 0
                        }
                        {...field}
                        value={field.value || ''}
                        onChange={(e) => {
                          const nextSubId = e.target.value;
                          field.onChange(nextSubId);

                          const matchedSub = availableSubTopics.find(
                            (st) => st.id === nextSubId
                          );
                          if (matchedSub && matchedSub.tags.length > 0) {
                            const mergedTags = Array.from(
                              new Set([
                                ...watchedTags,
                                ...matchedSub.tags.map((t) => t.name),
                              ])
                            );
                            form.setValue('tags', mergedTags);
                          }
                        }}
                      >
                        <option value="">
                          {!watchedTopicId
                            ? 'Select topic first'
                            : availableSubTopics.length === 0
                              ? 'No subtopics available'
                              : 'Select subtopic...'}
                        </option>
                        {availableSubTopics.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.name}
                          </option>
                        ))}
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Tags Manager (Auto-populated from Subtopic + Custom Tags) */}
            <div className="space-y-2 pt-2">
              <label className="block text-xs font-semibold uppercase text-gray-600">
                Tags (Auto-populated from Subtopic)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {watchedTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-medium text-indigo-800"
                  >
                    <Hash className="h-3 w-3" />
                    {tag}
                    <button
                      type="button"
                      onClick={() =>
                        form.setValue(
                          'tags',
                          watchedTags.filter((t) => t !== tag)
                        )
                      }
                      className="ml-1 text-indigo-500 hover:text-red-600"
                      title="Remove tag"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}

                {/* Re-addable Subtopic Suggested Tags if removed */}
                {suggestedTags
                  .filter((st) => !watchedTags.includes(st.name))
                  .map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() =>
                        form.setValue('tags', [...watchedTags, st.name])
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-dashed border-indigo-300 bg-white px-2.5 py-1 text-xs text-indigo-600 hover:bg-indigo-50"
                    >
                      <Plus className="h-3 w-3" />#{st.name}
                    </button>
                  ))}

                {/* Add custom tag input */}
                <div className="inline-flex items-center gap-1.5">
                  <Input
                    type="text"
                    placeholder="Add custom tag..."
                    value={customTagInput}
                    onChange={(e) => setCustomTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomTag();
                      }
                    }}
                    className="h-8 w-40 bg-white text-xs"
                    disabled={isPending}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={handleAddCustomTag}
                    disabled={isPending || !customTagInput.trim()}
                  >
                    Add Tag
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* 1B. Question Format, Difficulty & Time Limit */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <FormField
              control={form.control}
              name="difficulty"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Difficulty</FormLabel>
                  <FormControl>
                    <select
                      className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                      disabled={isPending}
                      {...field}
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Question Type</FormLabel>
                  <FormControl>
                    <select
                      className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                      disabled={isPending}
                      {...field}
                      onChange={(e) => {
                        field.onChange(e);
                        if (e.target.value === 'mcq') {
                          form.setValue('options', [
                            { id: 'A', text: '', isCorrect: true },
                            { id: 'B', text: '', isCorrect: false },
                          ]);
                        }
                        if (e.target.value === 'short_answer') {
                          form.setValue('acceptableAnswers', [{ value: '' }]);
                        }
                        if (e.target.value === 'theory') {
                          form.setValue('markingPoints', [{ value: '' }]);
                        }
                      }}
                    >
                      <option value="mcq">Multiple Choice</option>
                      <option value="true_false">True / False</option>
                      <option value="short_answer">Short Answer</option>
                      <option value="theory">Theory / Essay</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="timeLimitSeconds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Time Limit (seconds)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={5}
                      max={3600}
                      step={5}
                      placeholder="60"
                      disabled={isPending}
                      {...field}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* 2. Rich Text Editor for Question Stem */}
          <FormField
            control={form.control}
            name="content"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Question Content (Text, Images, Equations)</FormLabel>
                <FormControl>
                  <RichTextEditor
                    key={`content-${existingId || 'new'}-${editorResetKey}`}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Type your question stem here..."
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* 3. Dynamic Answer Configuration */}
          <div className="rounded-lg border bg-gray-50 p-6">
            <h4 className="mb-4 font-semibold text-gray-900">
              Answer Configuration
            </h4>

            {selectedType === 'mcq' && (
              <div className="space-y-4">
                {mcqFields.map((field, index) => (
                  <div key={field.id} className="flex items-center space-x-4">
                    <FormField
                      control={form.control}
                      name={`options.${index}.isCorrect`}
                      render={({ field: checkboxField }) => (
                        <input
                          type="checkbox"
                          className="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          checked={checkboxField.value}
                          onChange={checkboxField.onChange}
                        />
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`options.${index}.text`}
                      render={({ field: inputField }) => (
                        <FormItem className="flex-1 space-y-0">
                          <FormControl>
                            <Input
                              placeholder={`Option ${index + 1}`}
                              {...inputField}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeMcq(index)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
                {form.formState.errors.options?.root && (
                  <p className="text-sm font-medium text-red-500">
                    {form.formState.errors.options.root.message}
                  </p>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    appendMcq({
                      id: crypto.randomUUID(),
                      text: '',
                      isCorrect: false,
                    })
                  }
                >
                  + Add Option
                </Button>
              </div>
            )}

            {selectedType === 'true_false' && (
              <FormField
                control={form.control}
                name="correctAnswer"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <select
                        className="flex h-10 w-full max-w-xs rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                        onChange={(e) =>
                          field.onChange(e.target.value === 'true')
                        }
                        value={
                          field.value !== undefined ? String(field.value) : ''
                        }
                      >
                        <option value="" disabled>
                          Select correct answer...
                        </option>
                        <option value="true">True</option>
                        <option value="false">False</option>
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {selectedType === 'short_answer' && (
              <div className="space-y-4">
                {saFields.map((field, index) => (
                  <div key={field.id} className="flex items-center space-x-4">
                    <FormField
                      control={form.control}
                      name={`acceptableAnswers.${index}.value`}
                      render={({ field: inputField }) => (
                        <FormItem className="flex-1 space-y-0">
                          <FormControl>
                            <Input
                              placeholder="Enter an acceptable text answer..."
                              {...inputField}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeSa(index)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => appendSa({ value: '' })}
                >
                  + Add Acceptable Answer
                </Button>
              </div>
            )}

            {selectedType === 'theory' && (
              <div className="space-y-6">
                {/* Optional Word Limit */}
                <FormField
                  control={form.control}
                  name="wordLimit"
                  render={({ field }) => (
                    <FormItem className="max-w-xs">
                      <FormLabel>Word Limit (Optional)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={10}
                          max={10000}
                          placeholder="e.g. 500"
                          disabled={isPending}
                          value={field.value ?? ''}
                          onChange={(e) =>
                            field.onChange(
                              e.target.value
                                ? Number(e.target.value)
                                : undefined
                            )
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Model Answer (Rich Text) */}
                <FormField
                  control={form.control}
                  name="modelAnswer"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Model Answer (Optional)</FormLabel>
                      <FormControl>
                        <RichTextEditor
                          key={`model-answer-${existingId || 'new'}-${editorResetKey}`}
                          value={field.value || ''}
                          onChange={field.onChange}
                          placeholder="Write the ideal response or key paragraphs expected from the student..."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Marking Points / Rubric */}
                <div className="space-y-3">
                  <FormLabel>Marking Points / Grading Criteria</FormLabel>
                  {mpFields.map((field, index) => (
                    <div key={field.id} className="flex items-center space-x-4">
                      <FormField
                        control={form.control}
                        name={`markingPoints.${index}.value`}
                        render={({ field: inputField }) => (
                          <FormItem className="flex-1 space-y-0">
                            <FormControl>
                              <Input
                                placeholder={`Marking point ${index + 1} (e.g. "Defines osmosis accurately - 2 marks")`}
                                disabled={isPending}
                                {...inputField}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeMp(index)}
                        disabled={isPending}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => appendMp({ value: '' })}
                    disabled={isPending}
                  >
                    + Add Marking Point
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* 4. Answer Explanation (Rich Text) */}
          <FormField
            control={form.control}
            name="explanation"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Answer Explanation / Solution Rationale (Optional)
                </FormLabel>
                <FormControl>
                  <RichTextEditor
                    key={`explanation-${existingId || 'new'}-${editorResetKey}`}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Explain why the correct answer is right, include worked steps, formulas, or diagrams..."
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button
            type="submit"
            size="lg"
            className="w-full md:w-auto"
            disabled={isPending}
          >
            {isPending
              ? 'Saving to Database...'
              : existingId
                ? 'Save Updated Question'
                : 'Save Draft Question'}
          </Button>
        </form>
      </Form>
    </div>
  );
}