const bcrypt = require('bcryptjs');
const { User, Job, Candidate, Employee, Leave, Workflow } = require('../src/models');
async function seedDatabase() {
  if (!(await User.exists({ email: 'admin@talentflow.demo' }))) {
    await User.create({ name: 'Alex Morgan', email: 'admin@talentflow.demo', passwordHash: await bcrypt.hash('ChangeMe123!', 12), role: 'admin', department: 'People Operations' });
    console.log('Created demo admin: admin@talentflow.demo / ChangeMe123!');
  }
  let demoEmployee = await User.findOne({ email: 'employee@peoplepilot.demo' });
  if (!demoEmployee) {
    demoEmployee = await User.create({ name: 'Jamie Lee', email: 'employee@peoplepilot.demo', passwordHash: await bcrypt.hash('ChangeMe123!', 12), role: 'employee', department: 'Engineering' });
    console.log('Created demo employee: employee@peoplepilot.demo / ChangeMe123!');
  }
  if (await Job.countDocuments() === 0) {
    const jobs = await Job.insertMany([
      { title: 'Frontend Engineer', department: 'Engineering', location: 'Noida · Hybrid', employmentType: 'Full-time', description: 'Build accessible product experiences with React.', requiredSkills: ['React', 'JavaScript', 'CSS', 'REST APIs'], minExperience: 1 },
      { title: 'Data Scientist', department: 'Data & AI', location: 'Bengaluru · Hybrid', employmentType: 'Full-time', description: 'Build and evaluate data products and ML models.', requiredSkills: ['Python', 'SQL', 'Machine Learning', 'Statistics'], minExperience: 2 },
      { title: 'Talent Acquisition Partner', department: 'People', location: 'Remote · India', employmentType: 'Full-time', description: 'Partner with hiring teams and improve candidate experience.', requiredSkills: ['Recruitment', 'Stakeholder Management', 'Communication'], minExperience: 3 }
    ]);
    await Candidate.insertMany([
      { name: 'Sneha Patel', email: 'sneha@example.demo', headline: 'Frontend Developer', skills: ['React', 'JavaScript', 'CSS', 'REST APIs'], experienceYears: 2, summary: 'Frontend engineer focused on accessible dashboards.', job: jobs[0]._id, matchScore: 88, matchExplanation: 'Strong overlap with the core frontend skills.', status: 'Interview' },
      { name: 'Rahul Kumar', email: 'rahul@example.demo', headline: 'Data Scientist', skills: ['Python', 'SQL', 'Machine Learning', 'Pandas'], experienceYears: 3, summary: 'Applied ML and analytics experience.', job: jobs[1]._id, matchScore: 91, matchExplanation: 'Matches the required Python, SQL, and ML skills.', status: 'Shortlisted' },
      { name: 'Ankit Sharma', email: 'ankit@example.demo', headline: 'Backend Developer', skills: ['Node.js', 'Express', 'MongoDB', 'REST APIs'], experienceYears: 2, summary: 'Backend developer with API and database experience.', job: jobs[0]._id, matchScore: 62, matchExplanation: 'Some transferable API skills; React needs verification.', status: 'Reviewing' },
      { name: 'Priya Rajput', email: 'priya@example.demo', headline: 'ML Engineer', skills: ['Python', 'Scikit-learn', 'Statistics', 'SQL'], experienceYears: 2, summary: 'Builds data pipelines and ML prototypes.', job: jobs[1]._id, matchScore: 84, matchExplanation: 'Strong foundation in Python and applied ML.', status: 'Shortlisted' },
      { name: 'Vikash Mishra', email: 'vikash@example.demo', headline: 'Full Stack Developer', skills: ['React', 'Node.js', 'JavaScript'], experienceYears: 1, summary: 'Early-career full-stack developer.', job: jobs[0]._id, matchScore: 74, matchExplanation: 'Good React and JavaScript foundation.', status: 'New' }
    ]);
  }
  if (await Employee.countDocuments() === 0) {
    await Employee.insertMany([
      { name: 'Aarav Mehta', email: 'aarav@example.demo', role: 'Engineering Manager', department: 'Engineering', skills: ['React', 'Node.js', 'System Design'] },
      { name: 'Diya Singh', email: 'diya@example.demo', role: 'Product Designer', department: 'Product', skills: ['Figma', 'Research', 'Design Systems'] },
      { name: 'Kabir Verma', email: 'kabir@example.demo', role: 'Data Analyst', department: 'Data & AI', skills: ['Python', 'SQL', 'Power BI'] },
      { name: 'Meera Iyer', email: 'meera@example.demo', role: 'HR Business Partner', department: 'People', skills: ['Recruitment', 'Communication', 'Analytics'] },
      { name: 'Rohan Das', email: 'rohan@example.demo', role: 'Sales Lead', department: 'Sales', skills: ['Negotiation', 'CRM', 'Communication'] },
      { name: 'Ananya Rao', email: 'ananya@example.demo', role: 'Backend Engineer', department: 'Engineering', skills: ['Python', 'MongoDB', 'APIs'] }
    ]);
  }
  if (await Leave.countDocuments() === 0) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() + 7);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);
    await Leave.create({ employee: demoEmployee._id, employeeName: demoEmployee.name, type: 'Annual', startDate, endDate, reason: 'Demo request for a family commitment.' });
  }
  if (await Workflow.countDocuments() === 0) {
    await Workflow.insertMany([
      { title: 'Schedule final-round interviews', type: 'Interview', description: 'Coordinate panel availability for shortlisted candidates.', owner: 'Talent Team', status: 'In progress' },
      { title: 'Prepare new-joiner checklist', type: 'Onboarding', description: 'Ensure laptop, access, and orientation are ready.', owner: 'People Operations', status: 'Pending' },
      { title: 'Send interview feedback reminders', type: 'Notification', description: 'Remind interviewers to submit structured feedback.', owner: 'Talent Team', status: 'Completed' }
    ]);
  }
}
module.exports = { seedDatabase };
