# Naming and Text Changes on `ix-suggestions`

## Summary

This branch changes UI text only. Nothing else changed: no logic, props, styles, routes or identifiers. Changes are grouped by page below, each with the text before and after.

Conventions applied:
- **Title case** for page titles, section and dialog titles, buttons, table column headers, and field and data labels. Small words such as "to", "for" and "in" stay lowercase.
- **Sentence case** is kept for subtitles, descriptions, placeholders, toasts and screen reader labels.
- **Text box placeholders:** show an example of what to enter, not an instruction. The label already says what the field is, and an example stays useful once someone starts typing. Two placeholders changed:
  - Cycle description (wizard step 1): "Explain what this review cycle covers and what employees should do next." became "Annual review for the field team. Complete your self-evaluation by the due date."
  - Template description: "Describe the purpose and scope of this review template" became "e.g., Yearly review for all employees covering goals, performance, and development."
- **Terms:** one word per concept, defined in the table below.

### Terminology

| Concept | Term used | Replaces | Rule |
|---|---|---|---|
| Starting the process | **Create** (the dashboard button "Create Cycle") | "Launch cycle" on the dashboard | The dashboard button only opens the wizard, so it creates a draft and doesn't launch anything. |
| Finishing the process | **Launch** ("Launch Cycle", "Launch review cycle?", "Review cycle launched!") | Publish, Publishing, "Publish review" | Launching is the final action. "Publish" is gone from the UI. The template status "Published" is a different concept and is unchanged. |
| The thing being run | **Review cycle** (short form "cycle" in buttons) | "performance cycles", "Review process" | Keep button names short ("Create Cycle", "Launch Cycle", "Complete Cycle"). Use "review cycle" in titles, labels and sentences. Plural or singular follows context. |
| Wizard progress | **Step** ("Step 2 — Template") | "Review & Launch" as a step label | Only the wizard uses "step". The last step is named "Launch". |
| Parts of a review | **Phase** (Self-Evaluation, Manager Evaluation, Acknowledgment) | stage, step, review components | "Phase" is used for the parts of a review and for where a review is now. "Stage" is removed. "Current stage due" became "Next Due", which stays accurate when two phases are open at once. |
| The employee's own evaluation | **Self-Evaluation** (hyphenated) | Self Evaluation, Self evaluation, self eval | Hyphenated everywhere visible, except the abbreviated mobile tab "Self eval", which is unchanged. |
| Employee sign-off | **Acknowledgment** (American spelling) | Acknowledgement | Visible text only. Code identifiers, routes and status values keep `acknowledgement`. |
| Review state | **Complete** for a status, **Completed** for a dated event | "Completed" as a status, "Finished" | "Complete" on chips, badges and filters. "Completed on {date}" stays past tense. The employee tab "Completed", paired with "To do", is the one deliberate exception. |
| Dates | **Due date** for a phase, **End date** for the cycle | "Final deadline", "Deadline", "No deadline set" | "Ends {date}" and "No end date" describe the cycle as a whole. |
| People being reviewed | **Team member** (manager pages), **Employee** (elsewhere), **Participant** (wizard) | "direct report" on manager pages | A manager can review people who aren't direct reports, so "team member" is used. "Participants" stays as the wizard's term for the cycle's people. |
| Person doing the review | **Manager** (the Manager Evaluation role), **Supervisor** (the ERP's reporting relationship), **Reviewer** (whoever is assigned) | no change | "Supervisor" is kept because it's believed to be the ERP's (Spectrum) term, for example "Supervisor — Name". Please confirm. |

## Navigation (sidebar)

| Item | Before | After |
|---|---|---|
| Reviews item | Reviews Dashboard | Review Cycles |
| Templates item | Templates | Review Templates |

## Review Cycles dashboard (HR)

| Element | Before | After |
|---|---|---|
| Page title | Performance dashboard | Review Cycles |
| Subtitle | Monitor review cycles and track employee completion. | Create review cycles and track progress. |
| Table column | Cycle | Review Cycle |
| Button | Review groups | Review Groups |
| Button (opens the wizard) | Launch cycle | Create Cycle |
| Button | Clear filters | Clear Filters |

Cycle cards and the complete-cycle dialog:

| Element | Before | After |
|---|---|---|
| Button | Edit review | Edit Review |
| Button | View details | View Details |
| Buttons (card, and confirm button in the complete dialog) | Complete cycle | Complete Cycle |
| Complete dialog title | Complete cycle | Complete Cycle |

## Cycle detail

| Element | Before | After |
|---|---|---|
| Card title | Review cycle | Review Cycle |
| Edit dialog title | Edit review cycle | Edit Review Cycle |
| Field | Review cycle name | Review Cycle Name |
| Data labels | Created by / Start date / End date | Created By / Start Date / End Date |
| Buttons | Save changes / Clear filters / Complete cycle | Save Changes / Clear Filters / Complete Cycle |
| Table columns | Assign reviewer / Current stage due | Assign Reviewer / Next Due |
| Due date message | (previous step due date) | (previous phase due date) |
| Sequential hint (two places) | Sequential — each due date must be on or after the previous step. / Each due date must be on or after the previous step. | Sequential — each due date must be on or after the previous phase. / Each due date must be on or after the previous phase. |
| Empty state | No employees match the current filters. Try adjusting search, status, department, rating, or workflow stage. | No employees match the current filters. Try adjusting search, status, department, rating, or phase. |
| Phase card titles | Total employees / Employee review | Total Employees / Employee Review |
| Phase cards (screen reader) | Filter employees by workflow stage | Filter employees by phase |

## Launch cycle wizard

Header and steps:

| Element | Before | After |
|---|---|---|
| Last step name | Review & Launch | Launch |
| Title (new cycle) | Launch performance review cycle | Create review cycle |
| Subtitle | Configure the cycle, template, workflow, and participants before launching. | Configure the review cycle, template, workflow, and participants before launching. |
| Draft subtitle | Pick up where you left off. Save the draft again or publish when it is ready. | Pick up where you left off. Save the draft again or launch when it is ready. |

Step 1, cycle details:

| Element | Before | After |
|---|---|---|
| Field | Review cycle name | Review Cycle Name |
| Field | Description for participants | Description for Participants |
| Placeholder | Explain what this review cycle covers and what employees should do next. | Annual review for the field team. Complete your self-evaluation by the due date. |
| Help text | Start and end dates are set automatically when you launch: start is the publish date; end is the due date on the last workflow step (configure deadlines in step 3). | Start and end dates are set for you. The cycle starts the day you launch it. It ends on the due date of the last step. Set due dates in Workflow. |

Step 2, template:

| Element | Before | After |
|---|---|---|
| Heading | Template | Step 2 — Template |
| Search field | Search templates | Search Templates |

Step 4, participants:

| Element | Before | After |
|---|---|---|
| Buttons | Add employees | Add Employees |
| Group picker buttons | Select all groups / Clear selection / Create group | Select All Groups / Clear Selection / Create Group |
| Group picker columns | Group name / Default reviewer | Group Name / Default Reviewer |
| Participant dialog title | Add employees to review | Add Employees to Review |
| Participant dialog fields and columns | Cost center / Union code / Wage code | Cost Center / Union Code / Wage Code |
| Bulk reviewer fields | Reviewer for all shown / Custom reviewer for all shown | Reviewer for All Shown / Custom Reviewer for All Shown |
| Section heading | Employees in this review | Employees in This Review |
| Summary line | 1 employee selected · All reviewers assigned | 1 Employee Selected · All Reviewers Assigned |
| Summary line (other states) | n employees selected / No reviewer assignments yet / 1 needs reviewer / n need reviewer | n Employees Selected / No Reviewer Assignments Yet / 1 Needs Reviewer / n Need Reviewer |

Final step, launch:

| Element | Before | After |
|---|---|---|
| Card title | Review Process Timeline | Timeline |
| End date | Deadline: {date} | Ends {date} |
| No end date | No deadline set | No end date |
| Phase count | Parallel kickoff · n stages / Sequential · n steps | Parallel kickoff · n phases / Sequential · n phases |
| Groups card | Review groups | Review Groups |
| Email field | Participant email message | Participant Email Message |
| Parallel phases (screen reader) | Steps that run at the same time | Phases that run at the same time |
| Final button | Publish review | Launch Cycle |
| Final button (screen reader) | Publish review cycle | Launch review cycle |
| Dialog title | Publish review cycle? | Launch review cycle? |
| Dialog text | Publishing {name} starts it today. {participants} and their reviewers will be notified and can begin their reviews. | Launching {name} starts it today. {participants} and their reviewers will be notified and can begin their reviews. |
| Dialog alert | Final deadline: {date} | Ends {date} |
| Dialog button | Publish | Launch |
| Success screen | Review cycle published! | Review cycle launched! |

## Workflow and rating scale (wizard step 3 and cycle detail)

| Element | Before | After |
|---|---|---|
| Field group heading | Employee and manager kickoff | Employee and Manager Kickoff |
| Description | Configure review components, set due dates, and arrange the step order | Configure phases, set due dates, and arrange their order |
| Parallel note | Both evaluations are open at once and share one due date. Later steps still run in order after both are complete. | Both evaluations are open at once and share one due date. Later phases still run in order after both are complete. |
| Parallel hints (two places) | Enable both Self Evaluation and Manager Evaluation to use parallel kickoff. / Drag Self Evaluation and Manager Evaluation to reorder them. Employee Acknowledgment stays fixed at the end. Optional manager rating is configured under Manager Evaluation. | Enable both Self-Evaluation and Manager Evaluation to use parallel kickoff. / Drag Self-Evaluation and Manager Evaluation to reorder them. Employee Acknowledgment stays fixed at the end. Optional manager rating is configured under Manager Evaluation. |
| Drag handle (screen reader) | Drag to reorder {title}, step {n} | Drag to reorder {title}, phase {n} |
| Due date message | (previous step due date) | (previous phase due date) |
| Badge | Always included | Always Included |
| Button | Edit rating scale | Edit Rating Scale |
| Rating dialog title | Customize performance rating | Customize Performance Rating |
| Rating dialog button | Save rating scale | Save Rating Scale |
| Rating editor | Customize rating labels / Number of levels / Reset labels to defaults | Customize Rating Labels / Number of Levels / Reset Labels to Defaults |
| 4-star rating label | Exceeds | Exceeds expectations |
| Phase names | Self Evaluation / Due Date for Self Evaluation | Self-Evaluation / Due Date for Self-Evaluation |

## Review Groups

| Element | Before | After |
|---|---|---|
| Page title | Review groups | Review Groups |
| Subtitle | Create and maintain employee groups with a default reviewer for performance cycles. | Create and maintain employee groups with a default reviewer for performance review cycles. |
| Section heading | Review groups | Review Groups |
| Buttons | Create group / Save group | Create Group / Save Group |
| Columns | Group name / Default reviewer | Group Name / Default Reviewer |
| Delete dialog title | Delete review group | Delete Review Group |
| Group form fields | Group name / Default reviewer / Custom reviewer / Cost center | Group Name / Default Reviewer / Custom Reviewer / Cost Center |
| Group form heading | Employees in this group | Employees in This Group |
| Members dialog column | Active review cycle | Active Review Cycle |
| Unassigned employees dialog | Unassigned employees / Assign selected / Review group / Review cycle | Unassigned Employees / Assign Selected / Review Group / Review Cycle |

## Review Templates

| Element | Before | After |
|---|---|---|
| Page title | Review templates | Review Templates |
| Subtitle | Create and manage evaluation templates (up to 10 questions). | Create templates to use when you launch a review cycle. |
| Tabs | Active templates (n) / Archived templates (n) | Active Templates (n) / Archived Templates (n) |
| Columns | Updated by / Last update | Updated By / Last Updated |
| Archive dialog title | Archive template | Archive Template |
| Archive dialog text | Archive {name}? It will move to Archived templates and will not appear when launching new review cycles. You can restore it later from the Archived tab. | Archive {name}? It will move to Archived Templates and will not appear when launching new review cycles. You can restore it later from the Archived tab. |
| Description placeholder | Describe the purpose and scope of this review template | e.g., Yearly review for all employees covering goals, performance, and development. |
| Question option | This question is required | This Question Is Required |

## Team Reviews (manager)

| Element | Before | After |
|---|---|---|
| Page title | Manager Dashboard | Team Reviews |
| Card title | Team Performance Reviews | Team Member Reviews |
| Card subtitle | One review per direct report. Items needing your manager feedback are listed first. | One review per team member. Reviews that need your feedback are listed first. |
| Cycle picker label (added on main) | Review cycle | Review Cycle |
| Team card metric (text on current main) | Direct reports in this review | Team members in this review |
| Table column | Process | Last Update |
| Queue filter labels (constants) | With employee / Your review / Acknowledgement | With Employee / Your Review / Acknowledgment |
| KPI cards | With employee / Your review | With Employee / Your Review |
| Acknowledgment card | Acknowledgement | Acknowledgment |
| Acknowledgment footer | {n} awaiting acknowledgement / All acknowledgements complete | {n} awaiting acknowledgment / All acknowledgments complete |
| Completed card | Completed (title and badge) / Finished reviews | Complete (title and badge) / Completed reviews |
| Row buttons | Start review / Continue review / View review | Start Review / Continue Review / View Review |
| Button | Clear filters | Clear Filters |
| Filter bar (all dashboards) | Completed / Cost center / Clear all filters | Complete / Cost Center / Clear All Filters |

## Manager review form

| Element | Before | After |
|---|---|---|
| Buttons | Save draft / Submit review | Save Draft / Submit Review |
| Dialog title | Submit review | Submit Review |
| Data labels | Employee response / Manager feedback | Employee Response / Manager Feedback |
| Documents headings | Manager supporting documents / Acknowledgement documents | Manager Supporting Documents / Acknowledgment Documents |
| Messages (three places) | Your feedback was submitted and is awaiting employee acknowledgement. This review is read only. / Submit your review for {name}? It will be sent to them for acknowledgement, and you won't be able to edit it after submitting. / attached with "their acknowledgement" | Your feedback was submitted and is awaiting employee acknowledgment. This review is read only. / Submit your review for {name}? It will be sent to them for acknowledgment, and you won't be able to edit it after submitting. / attached with "their acknowledgment" |
| Return to employee | Return to employee / Send back to | Return to Employee / Send Back to |

## Employee pages

| Element | Before | After |
|---|---|---|
| Page title | My reviews | My Reviews |
| Review card buttons | Complete self-evaluation / Accept review / Complete review / View details | Complete Self-Evaluation / Accept Review / Complete Review / View Details |
| Demo bar | Show reviews / Empty view (demo) | Show Reviews / Empty View (Demo) |
| Demo alert text | Review cards are hidden. Use Show reviews to restore your list. | Review cards are hidden. Use Show Reviews to restore your list. |
| Empty state | No open reviews. Switch to Completed to see finished reviews. | No open reviews. Switch to Completed to see completed reviews. |
| Mobile toggle | Desktop view | Desktop View |
| Self-evaluation footer | Save for later | Save for Later |
| Acceptance screen | Review acceptance (title and panel) / Submit acceptance | Review Acceptance (title and panel) / Submit Acceptance |
| Employee details | Secondary phone | Secondary Phone |

## Review detail and acceptance summary

| Element | Before | After |
|---|---|---|
| Tab label | Self evaluation | Self-evaluation |
| Section heading | Self Evaluation | Self-Evaluation |
| Section headings | Manager review / Review summary / Employee acceptance / Your acceptance | Manager Review / Review Summary / Employee Acceptance / Your Acceptance |
| Summary label | Employee (self evaluation) | Employee (self-evaluation) |
| Data label (all places) | Overall performance rating | Overall Performance Rating |
| Page heading | Performance review acceptance | Performance Review Acceptance |
| Documents | Supporting documents / Manager supporting documents / Clear all attachments | Supporting Documents / Manager Supporting Documents / Clear All Attachments |
| Status label | Employee Acknowledgement | Employee Acknowledgment |

## Decisions needed

- **Sentence case versus title case.** This branch applies title case to titles, buttons, headings and labels, and keeps sentence case for body text. Please confirm this is the convention to use throughout.
- **Evaluation versus review** (the individual's part versus the cycle as a whole) is deferred. "Manager Evaluation" and "Start Review" currently coexist.

## Left unchanged on purpose

- "Supervisor" labels, which follow the ERP's term
- Code identifiers such as `acknowledgement`, the `/launch-cycle` URL and the "Published" template status
- Copies of the rating labels in `integration/traqspera-web/`, which may need regenerating
- The merge of main bumped `SEED_VERSION` to 38 (a seed-data fix with no text changes), so saved browser data reseeds on next load and picks up "Exceeds expectations". Clear local storage if an old label still shows.
- The phase count in the launch summary still counts timeline rows, so a parallel cycle shows one fewer phase than it has

## Notes for implementation

- **Shared label.** "Employee Review" (`WORKFLOW_REVIEW_STAGE_LABELS.employee_review` in `utils/workflow.ts`) is a shared string. Besides the cycle detail phase card title, it also shows in the manager table's Last Update column and in any status chip that uses it.
- **Unchanged on purpose.** The "Not started" phase label, the mobile tab "Self eval", and the wizard title "Edit draft review cycle" are still sentence case. They were not part of any request, so decide whether to align them.
- **Constants.** `MANAGER_TEAM_QUEUE_LABELS` in `utils/dashboardFilters.ts` changed, but nothing in the UI currently reads it, so the change isn't visible on any page.
