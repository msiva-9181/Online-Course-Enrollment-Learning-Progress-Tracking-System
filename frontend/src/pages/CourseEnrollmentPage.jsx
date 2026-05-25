import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { api } from '../api/axiosClient.js';
import { Button } from '../components/Button.jsx';
import { Loader } from '../components/Loader.jsx';
import { Modal } from '../components/Modal.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function CourseEnrollmentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get(`/courses/${id}`).then((response) => setCourse(response.data.data)).finally(() => setLoading(false));
  }, [id]);

  async function enroll() {
    setSubmitting(true);
    try {
      const response = await api.post('/enrollments', { courseId: Number(id) });
      showToast(response.data.message);
      navigate(`/courses/${id}`);
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <Loader label="Preparing enrollment..." />;
  }

  return (
    <main className="page">
      <Modal title="Confirm Enrollment" onClose={() => navigate(`/courses/${id}`)}>
        <div className="modal-body">
          <h3>{course?.title}</h3>
          <p>{course?.description}</p>
          <div className="mini-stats">
            <span>{course?.category}</span>
            <span>{course?.duration} hours</span>
            <StatusBadge tone={course?.enrollment_status === 'Open' ? 'success' : 'warning'}>{course?.enrollment_status}</StatusBadge>
          </div>
          <div className="form-actions">
            <Link className="secondary-button" to={`/courses/${id}`}>Cancel</Link>
            <Button onClick={enroll} disabled={submitting || course?.enrollment_status !== 'Open'}>
              <CheckCircle2 size={17} />
              {submitting ? 'Enrolling...' : 'Confirm Enrollment'}
            </Button>
          </div>
        </div>
      </Modal>
    </main>
  );
}

