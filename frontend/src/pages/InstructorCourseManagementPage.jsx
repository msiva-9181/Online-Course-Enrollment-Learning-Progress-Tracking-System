import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit, Plus, Trash2 } from 'lucide-react';
import { api } from '../api/axiosClient.js';
import { Button } from '../components/Button.jsx';
import { Loader } from '../components/Loader.jsx';
import { Modal } from '../components/Modal.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { Table } from '../components/Table.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function InstructorCourseManagementPage() {
  const { showToast } = useToast();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function loadCourses() {
    setLoading(true);
    try {
      const response = await api.get('/courses?limit=50&enrollmentStatus=');
      setCourses(response.data.data);
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCourses();
  }, []);

  async function confirmDelete() {
    try {
      const response = await api.delete(`/courses/${deleteTarget.id}`);
      showToast(response.data.message);
      setDeleteTarget(null);
      loadCourses();
    } catch (error) {
      showToast(error.message, 'error');
    }
  }

  return (
    <main className="page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Instructor course management</p>
          <h1>Create, edit, and retire courses</h1>
        </div>
        <Link className="primary-button" to="/courses/new">
          <Plus size={18} />
          Add Course
        </Link>
      </section>

      {loading ? (
        <Loader label="Loading courses..." />
      ) : (
        <Table
          rows={courses}
          columns={[
            { key: 'title', label: 'Course' },
            { key: 'category', label: 'Category' },
            { key: 'difficulty_level', label: 'Difficulty' },
            { key: 'enrollment_status', label: 'Status', render: (row) => <StatusBadge tone={row.enrollment_status === 'Open' ? 'success' : 'warning'}>{row.enrollment_status}</StatusBadge> },
            { key: 'enrollment_count', label: 'Enrollments' },
            {
              key: 'actions',
              label: 'Actions',
              render: (row) => (
                <div className="table-actions">
                  <Link className="secondary-button" to={`/courses/${row.id}/edit`}><Edit size={16} />Edit</Link>
                  <Button variant="danger" onClick={() => setDeleteTarget(row)}><Trash2 size={16} />Delete</Button>
                </div>
              )
            }
          ]}
        />
      )}

      {deleteTarget ? (
        <Modal title="Delete Course" onClose={() => setDeleteTarget(null)}>
          <div className="modal-body">
            <p>Delete <strong>{deleteTarget.title}</strong>? Related lessons, assignments, enrollments, and progress records will be removed.</p>
            <div className="form-actions">
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button variant="danger" onClick={confirmDelete}>Delete</Button>
            </div>
          </div>
        </Modal>
      ) : null}
    </main>
  );
}

