import { ExamBlueprintService, type BlueprintActor } from '../exam-blueprint.service';
import type { CreateExamBlueprintInput, UpdateSchoolHeaderInput } from '@/core/schemas/exam.schema';

describe('ExamBlueprintService Unit Tests', () => {
  let service: ExamBlueprintService;
  let mockRepository: any;

  const SCHOOL_ID = '11111111-1111-4111-8111-111111111111';
  const OTHER_SCHOOL_ID = '22222222-2222-4222-8222-222222222222';
  const MATH_SUBJECT_ID = '33333333-3333-4333-8333-333333333333';
  const PHYSICS_SUBJECT_ID = '44444444-4444-4444-8444-444444444444';
  const BLUEPRINT_ID = '55555555-5555-4555-8555-555555555555';

  const adminActor: BlueprintActor = {
    id: 'user-admin-1',
    role: 'Admin',
    schoolId: SCHOOL_ID,
    assignedSubjectIds: [],
  };

  const hodMathActor: BlueprintActor = {
    id: 'user-hod-1',
    role: 'HOD',
    schoolId: SCHOOL_ID,
    assignedSubjectIds: [MATH_SUBJECT_ID],
  };

  const teacherMathActor: BlueprintActor = {
    id: 'user-teacher-1',
    role: 'Teacher',
    schoolId: SCHOOL_ID,
    assignedSubjectIds: [MATH_SUBJECT_ID],
  };

  const unassignedActor: BlueprintActor = {
    id: 'user-unassigned-1',
    role: 'Unassigned',
    schoolId: SCHOOL_ID,
    assignedSubjectIds: [],
  };

  const validBlueprintInput: CreateExamBlueprintInput = {
    schoolId: SCHOOL_ID,
    subjectId: MATH_SUBJECT_ID,
    name: 'SS3 Mathematics Mock Paper',
    description: 'WAEC-style Objective + Theory mock blueprint',
    examMode: 'waec_strict',
    headerTemplate: 'waec_style',
    headerConfig: { show_logo: true, show_score_summary: true },
    noRepeatDays: 180,
    sectionRules: [
      {
        sectionOrder: 1,
        sectionLabel: 'SECTION A',
        title: 'Objective Test',
        questionType: 'mcq',
        layoutColumns: 2,
        startsOnNewPage: false,
        slots: [{ questionType: 'mcq', difficulty: 'medium', tags: [], count: 40 }],
      },
      {
        sectionOrder: 2,
        sectionLabel: 'SECTION B',
        title: 'Theory',
        questionType: 'theory',
        layoutColumns: 1,
        startsOnNewPage: true,
        questionsToAnswer: 5,
        slots: [{ questionType: 'theory', difficulty: 'hard', tags: [], count: 8 }],
      },
    ],
  };

  beforeEach(() => {
    mockRepository = {
      getSchoolById: jest.fn(),
      updateSchoolHeader: jest.fn(),
      getBlueprintsBySubject: jest.fn(),
      getBlueprintById: jest.fn(),
      createBlueprint: jest.fn(),
      deleteBlueprint: jest.fn(),
    };

    service = new ExamBlueprintService(mockRepository);
  });

  // ==========================================================================
  // 1. SCHOOL HEADER SETTINGS
  // ==========================================================================

  describe('getSchoolHeaderSettings', () => {
    it('fetches school settings when given a valid UUID', async () => {
      mockRepository.getSchoolById.mockResolvedValue({ id: SCHOOL_ID, name: 'MasterO High' });

      const result = await service.getSchoolHeaderSettings(SCHOOL_ID);

      expect(mockRepository.getSchoolById).toHaveBeenCalledWith(SCHOOL_ID);
      expect(result).toEqual({ id: SCHOOL_ID, name: 'MasterO High' });
    });

    it('rejects an invalid school UUID before hitting repository', async () => {
      await expect(service.getSchoolHeaderSettings('bad-id')).rejects.toThrow(
        'Invalid record ID.'
      );
      expect(mockRepository.getSchoolById).not.toHaveBeenCalled();
    });
  });

  describe('updateSchoolHeaderSettings', () => {
    const headerInput: UpdateSchoolHeaderInput = {
      schoolId: SCHOOL_ID,
      name: 'MasterO International College',
      code: 'MIC',
      defaultHeaderTemplate: 'standard_school',
      headerConfig: { show_logo: true, show_motto: true },
    };

    it('allows Admin/Superuser to update their own school header settings', async () => {
      mockRepository.updateSchoolHeader.mockResolvedValue({ id: SCHOOL_ID, ...headerInput });

      const result = await service.updateSchoolHeaderSettings(headerInput, adminActor);

      expect(mockRepository.updateSchoolHeader).toHaveBeenCalledTimes(1);
      expect(result.name).toBe('MasterO International College');
    });

    it('blocks Teachers or HODs from updating school-wide header settings', async () => {
      await expect(
        service.updateSchoolHeaderSettings(headerInput, hodMathActor)
      ).rejects.toThrow('Only Admins or Superusers can update school exam header settings.');

      expect(mockRepository.updateSchoolHeader).not.toHaveBeenCalled();
    });

    it('blocks cross-tenant school header modifications', async () => {
      const otherSchoolAdmin: BlueprintActor = {
        ...adminActor,
        schoolId: OTHER_SCHOOL_ID,
      };

      await expect(
        service.updateSchoolHeaderSettings(headerInput, otherSchoolAdmin)
      ).rejects.toThrow('You cannot modify header settings for another school.');

      expect(mockRepository.updateSchoolHeader).not.toHaveBeenCalled();
    });
  });

  // ==========================================================================
  // 2. BLUEPRINT CRUD & SUBJECT ISOLATION
  // ==========================================================================

  describe('createBlueprint', () => {
    it('allows an assigned Teacher or HOD to create a blueprint for their subject', async () => {
      mockRepository.createBlueprint.mockResolvedValue({
        id: BLUEPRINT_ID,
        name: validBlueprintInput.name,
      });

      const result = await service.createBlueprint(validBlueprintInput, teacherMathActor);

      expect(mockRepository.createBlueprint).toHaveBeenCalledWith(
        expect.objectContaining({
          school_id: SCHOOL_ID,
          subject_id: MATH_SUBJECT_ID,
          created_by: teacherMathActor.id,
          exam_mode: 'waec_strict',
          no_repeat_days: 180,
        })
      );
      expect(result.id).toBe(BLUEPRINT_ID);
    });

    it('allows an Admin to create a blueprint for any subject in their school', async () => {
      mockRepository.createBlueprint.mockResolvedValue({ id: BLUEPRINT_ID });

      await service.createBlueprint(
        { ...validBlueprintInput, subjectId: PHYSICS_SUBJECT_ID },
        adminActor
      );

      expect(mockRepository.createBlueprint).toHaveBeenCalledTimes(1);
    });

    it('blocks a Teacher from creating a blueprint for an unassigned subject', async () => {
      await expect(
        service.createBlueprint(
          { ...validBlueprintInput, subjectId: PHYSICS_SUBJECT_ID },
          teacherMathActor
        )
      ).rejects.toThrow('You are not authorized to manage exam blueprints for this subject.');

      expect(mockRepository.createBlueprint).not.toHaveBeenCalled();
    });

    it('blocks Unassigned users from creating blueprints', async () => {
      await expect(
        service.createBlueprint(validBlueprintInput, unassignedActor)
      ).rejects.toThrow('You are not authorized to manage exam blueprints for this subject.');

      expect(mockRepository.createBlueprint).not.toHaveBeenCalled();
    });

    it('rejects blueprints where questionsToAnswer exceeds total section questions', async () => {
      const invalidSectionInput: CreateExamBlueprintInput = {
        ...validBlueprintInput,
        sectionRules: [
          {
            sectionOrder: 1,
            sectionLabel: 'SECTION B',
            questionType: 'theory',
            layoutColumns: 1,
            startsOnNewPage: false,
            questionsToAnswer: 10, // Exceeds slot count of 4
            slots: [{ questionType: 'theory', tags: [], count: 4 }],
          },
        ],
      };

      await expect(
        service.createBlueprint(invalidSectionInput, adminActor)
      ).rejects.toThrow('Questions to answer cannot exceed total questions selected in the section.');

      expect(mockRepository.createBlueprint).not.toHaveBeenCalled();
    });
  });

  describe('getBlueprints', () => {
    it('filters blueprints down to assigned subjects for Teachers/HODs', async () => {
      mockRepository.getBlueprintsBySubject.mockResolvedValue([
        { id: 'bp-math', subject_id: MATH_SUBJECT_ID },
        { id: 'bp-phys', subject_id: PHYSICS_SUBJECT_ID },
      ]);

      const result = await service.getBlueprints(hodMathActor);

      expect(result).toEqual([{ id: 'bp-math', subject_id: MATH_SUBJECT_ID }]);
    });

    it('returns all school blueprints for Admins', async () => {
      const all = [
        { id: 'bp-math', subject_id: MATH_SUBJECT_ID },
        { id: 'bp-phys', subject_id: PHYSICS_SUBJECT_ID },
      ];
      mockRepository.getBlueprintsBySubject.mockResolvedValue(all);

      const result = await service.getBlueprints(adminActor);

      expect(result).toHaveLength(2);
    });
  });

  describe('deleteBlueprint', () => {
    it('deletes a blueprint when actor is authorized for its subject', async () => {
      mockRepository.getBlueprintById.mockResolvedValue({
        id: BLUEPRINT_ID,
        school_id: SCHOOL_ID,
        subject_id: MATH_SUBJECT_ID,
      });

      await service.deleteBlueprint(BLUEPRINT_ID, hodMathActor);

      expect(mockRepository.deleteBlueprint).toHaveBeenCalledWith(BLUEPRINT_ID);
    });

    it('blocks deletion if blueprint belongs to a different school', async () => {
      mockRepository.getBlueprintById.mockResolvedValue({
        id: BLUEPRINT_ID,
        school_id: OTHER_SCHOOL_ID,
        subject_id: MATH_SUBJECT_ID,
      });

      await expect(
        service.deleteBlueprint(BLUEPRINT_ID, adminActor)
      ).rejects.toThrow('Blueprint not found in your school.');

      expect(mockRepository.deleteBlueprint).not.toHaveBeenCalled();
    });
  });
});