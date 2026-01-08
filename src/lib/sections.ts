// Section mappings for all grade levels and strands

export type Strand_7_10 = 'SPA' | 'STE' | 'BEC';
export type Strand_11_12 = 'STEM' | 'ABM' | 'HUMSS';
export type Strand = Strand_7_10 | Strand_11_12;

export interface SectionMapping {
    [grade: string]: {
        [strand: string]: string[];
    };
}

export const SECTIONS: SectionMapping = {
    '7': {
        'STE': [],
        'SPA': [],
        'BEC': []
    },
    '8': {
        'STE': ['Fe Del Mundo', 'Pedro Escuro', 'Angel Alcala'],
        'SPA': ['Fernando Amorsolo', 'Lino Brocka'],
        'BEC': ['Sampaguita', 'Allium', 'Anthurium', 'Begonia', 'Calla Lily', 'Carnation', 'Cattleya', 'Daisy', 'Daffodil']
    },
    '9': {
        'STE': ['Alfredo C. Santos', 'Julian A. Banzon'],
        'SPA': ['Lucresia Kasilag'],
        'BEC': ['Rizal', 'Bonifacio', 'Mabini', 'Abad Santos', 'Arellano', 'Aquino', 'Agoncillo', 'Alvarez']
    },
    '10': {
        'STE': ['Zara', 'Quisumbing'],
        'SPA': [],
        'BEC': []
    },
    '11': {
        'STEM': ['Archimedes', 'Descartes', 'Diocles', 'Eudoxus', 'Hypatia'],
        'ABM': ['Jobs', 'Edison'],
        'HUMSS': ['Beethoven', 'Handel', 'Shubert', 'Mozart']
    },
    '12': {
        'STEM': ['Aristotle', 'Dalton', 'Democritus', 'Euclid', 'Socrates'],
        'ABM': ['Fayol', 'Gray', 'Kotler'],
        'HUMSS': ['Boticelli', 'Da Vinci', 'Michelangelo']
    }
};

export const GRADE_LEVELS = ['7', '8', '9', '10', '11', '12'] as const;

export const STRANDS_7_10: Strand_7_10[] = ['SPA', 'STE', 'BEC'];
export const STRANDS_11_12: Strand_11_12[] = ['STEM', 'ABM', 'HUMSS'];

export function getStrandsForGrade(grade: string): Strand[] {
    const gradeNum = parseInt(grade);
    if (gradeNum >= 7 && gradeNum <= 10) {
        return STRANDS_7_10;
    } else if (gradeNum >= 11 && gradeNum <= 12) {
        return STRANDS_11_12;
    }
    return [];
}

export function getSectionsForGradeAndStrand(grade: string, strand: string): string[] {
    if (!SECTIONS[grade] || !SECTIONS[grade][strand]) {
        return [];
    }
    return SECTIONS[grade][strand];
}

export function isValidGrade(grade: string): boolean {
    return GRADE_LEVELS.includes(grade as any);
}

export function isValidStrandForGrade(grade: string, strand: string): boolean {
    const validStrands = getStrandsForGrade(grade);
    return validStrands.includes(strand as any);
}
