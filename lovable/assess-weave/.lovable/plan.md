

## Fix Home Page Hero Title

**Current title:**
> When explaining value of data, analytics, and AI, clarity is non-negotiable.

**New title:**
> Clarity is non-negotiable for explaining value of your data, analytics and AI

### Change
Update the headline in `src/pages/Index.tsx` (lines 121-129) to restructure the sentence so "Clarity is non-negotiable" leads, followed by "for explaining value of your data, analytics and AI" as the white text portion.

### Technical Detail
- File: `src/pages/Index.tsx`, lines ~121-129
- Swap the order: the teal-colored text ("Clarity is non-negotiable") comes first, then a line break, then the white text ("for explaining value of your data, analytics and AI")
- Note the addition of "your" before "data" and removal of the Oxford comma before "and AI" per the user's phrasing

