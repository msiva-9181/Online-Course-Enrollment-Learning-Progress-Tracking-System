import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api, downloadWithAuth } from '../api/axiosClient.js';
import { Button } from '../components/Button.jsx';
import { Loader } from '../components/Loader.jsx';
import { ProgressBar } from '../components/ProgressBar.jsx';
import { Table } from '../components/Table.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function AnalyticsDashboardPage() {
  const { showToast } = useToast();
  const [topStudents, setTopStudents] = useState([]);
  const [courseCompletion, setCourseCompletion] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAnalytics() {
      const [topResponse, completionResponse] = await Promise.all([
        api.get('/dashboard/top-students'),
        api.get('/dashboard/course-completion')
      ]);
      setTopStudents(topResponse.data.data);
      setCourseCompletion(completionResponse.data.data);
      setLoading(false);
    }

    loadAnalytics().catch((error) => {
      showToast(error.message, 'error');
      setLoading(false);
    });
  }, [showToast]);

  async function exportReport() {
    try {
      await downloadWithAuth('/reports/progress.csv', 'learning-progress-report.csv');
      showToast('Progress report exported');
    } catch (error) {
      showToast(error.message, 'error');
    }
  }

  if (loading) {
    return <Loader label="Loading analytics..." />;
  }

  return (
    <main className="page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Analytics dashboard</p>
          <h1>Student performance and course completion insights</h1>
        </div>
        <Button onClick={exportReport}>
          <Download size={18} />
          Export Reports
        </Button>
      </section>

      <section className="dashboard-grid">
        <div className="panel">
          <div className="section-heading"><h2>Top-performing students</h2><span>Leaderboard</span></div>
          <Table
            rows={topStudents}
            columns={[
              { key: 'name', label: 'Student' },
              { key: 'average_progress', label: 'Progress', render: (row) => `${row.average_progress}%` },
              { key: 'average_score', label: 'Score', render: (row) => `${row.average_score}%` },
              { key: 'enrolled_courses', label: 'Courses' }
            ]}
          />
        </div>
        <div className="panel">
          <div className="section-heading"><h2>Course completion</h2><span>Average progress</span></div>
          <div className="stack">
            {courseCompletion.map((course) => (
              <article className="compact-row" key={course.id}>
                <div><strong>{course.title}</strong><span>{course.category} - {course.enrollments} enrollments</span></div>
                <ProgressBar value={course.average_completion} label="Completion" />
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

