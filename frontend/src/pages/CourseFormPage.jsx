import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/axiosClient.js';
import { Button } from '../components/Button.jsx';
import { Input } from '../components/Input.jsx';
import { Loader } from '../components/Loader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const blankCourse = {
  title: '',
  description: '',
  category: '',
  duration: 12,
  difficultyLevel: 'Beginner',
  enrollmentStatus: 'Open',
  instructorId: ''
};

export function CourseFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState(blankCourse);
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(Boolean(id));
  const editing = Boolean(id);

  useEffect(() => {
    let ignore = false;

    async function loadFormData() {
      try {
        const requests = [api.get('/users?role=instructor')];
        if (editing) {
          requests.push(api.get(`/courses/${id}`));
        }
        const [usersResponse, courseResponse] = await Promise.all(requests);
        if (!ignore) {
          setInstructors(usersResponse.data.data);
          const firstInstructor = usersResponse.data.data[0]?.id || '';
          if (courseResponse) {
            const course = courseResponse.data.data;
            setForm({
              title: course.title,
              description: course.description,
              category: course.category,
              duration: course.duration,
              difficultyLevel: course.difficulty_level,
              enrollmentStatus: course.enrollment_status,
              instructorId: course.instructor_id
            });
          } else {
            setForm((current) => ({ ...current, instructorId: firstInstructor }));
          }
        }
      } catch (error) {
        showToast(error.message, 'error');
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadFormData();
    return () => {
      ignore = true;
    };
  }, [editing, id, showToast]);

  async function handleSubmit(event) {
    event.preventDefault();
    const body = { ...form, duration: Number(form.duration), instructorId: Number(form.instructorId) };
    try {
      const response = editing ? await api.put(`/courses/${id}`, body) : await api.post('/courses', body);
      showToast(response.data.message);
      navigate('/instructor/courses');
    } catch (error) {
      showToast(error.message, 'error');
    }
  }

  if (loading) {
    return <Loader label="Loading course form..." />;
  }

  return (
    <main className="page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">{editing ? 'Edit course' : 'Add course'}</p>
          <h1>{editing ? 'Update course details' : 'Create a new learning track'}</h1>
        </div>
      </section>
      <form className="form-panel" onSubmit={handleSubmit}>
        <Input label="Title" required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
        <Input label="Category" required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
        <label className="field field--wide">
          <span>Description</span>
          <textarea required rows="5" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
        </label>
        <Input label="Duration Hours" type="number" min="1" required value={form.duration} onChange={(event) => setForm({ ...form, duration: event.target.value })} />
        <label className="field">
          <span>Difficulty</span>
          <select value={form.difficultyLevel} onChange={(event) => setForm({ ...form, difficultyLevel: event.target.value })}>
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>
        </label>
        <label className="field">
          <span>Enrollment Status</span>
          <select value={form.enrollmentStatus} onChange={(event) => setForm({ ...form, enrollmentStatus: event.target.value })}>
            <option>Open</option>
            <option>Closed</option>
            <option>Draft</option>
          </select>
        </label>
        {user.role !== 'instructor' ? (
          <label className="field">
            <span>Instructor</span>
            <select value={form.instructorId} onChange={(event) => setForm({ ...form, instructorId: event.target.value })}>
              {instructors.map((instructor) => (
                <option key={instructor.id} value={instructor.id}>{instructor.name}</option>
              ))}
            </select>
          </label>
        ) : null}
        <div className="form-actions field--wide">
          <Button variant="secondary" type="button" onClick={() => navigate('/instructor/courses')}>Cancel</Button>
          <Button type="submit">{editing ? 'Save Changes' : 'Create Course'}</Button>
        </div>
      </form>
    </main>
  );
}

