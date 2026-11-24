'use client';

import { useState, useTransition } from 'react';
import { useForm, useFieldArray, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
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

interface QuestionFormValues {
  type: 'mcq' | 'true_false' | 'short_answer';
  subjectId: string;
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
}

interface QuestionFormProps {
  subjects: { id: string; name: string }[];
  initialData?: any;
  existingId?: string | null;
}

const DEFAULT_VALUES: QuestionFormValues = {
  type: 'mcq',
  subjectId: '',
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
  correctAnswer: true,
};

export function QuestionForm({
  subjects,
  initialData,
  existingId,
}: QuestionFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [editorResetKey, setEditorResetKey] = useState(0);
  const [isPending, startTransition] = useTransition();

  const form = useForm<QuestionFormValues>({
    resolver: zodResolver(QuestionSubmissionSchema) as any,
    defaultValues: initialData
      ? {
          ...DEFAULT_VALUES,
          ...initialData,
          timeLimitSeconds: initialData.timeLimitSeconds ?? 60,
          explanation: initialData.explanation || '',
          acceptableAnswers:
            Array.isArray(initialData.acceptableAnswers) &&
            initialData.acceptableAnswers.length > 0
              ? initialData.acceptableAnswers.map((a: any) =>
                  typeof a === 'string' ? { value: a } : a
                )
              : [{ value: '' }],
        }
      : DEFAULT_VALUES,
  });

  const selectedType = useWatch({ control: form.control, name: 'type' });

  const {
    fields: mcqFields,
    append: appendMcq,
    remove: removeMcq,
  } = useFieldArray({
    control: form.control,
    name: 'options',
  });

  const {
    fields: saFields,
    append: appendSa,
    remove: removeSa,
  } = useFieldArray({
    control: form.control,
    name: 'acceptableAnswers',
  });

  const onSubmit = (data: QuestionFormValues) => {
    setError(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const formattedData = {
        ...data,
        timeLimitSeconds: Number(data.timeLimitSeconds) || 60,
        explanation: data.explanation || '',
        acceptableAnswers: data.acceptableAnswers?.map((a) => a.value) || [],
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

          {/* 1. Global Taxonomy, Difficulty, Type & Time Limit */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <FormField
              control={form.control}
              name="subjectId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subject</FormLabel>
                  <FormControl>
                    <select
                      className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                      disabled={isPending}
                      {...field}
                    >
                      <option value="" disabled>
                        Select a subject...
                      </option>
                      {subjects.map((s) => (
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
                      }}
                    >
                      <option value="mcq">Multiple Choice</option>
                      <option value="true_false">True / False</option>
                      <option value="short_answer">Short Answer</option>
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