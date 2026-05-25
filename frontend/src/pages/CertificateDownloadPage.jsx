import { useEffect, useState } from 'react';
import { Award, Download } from 'lucide-react';
import { api, downloadWithAuth } from '../api/axiosClient.js';
import { Button } from '../components/Button.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { Loader } from '../components/Loader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../utils/format.js';

export function CertificateDownloadPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/certificates/${user.id}`)
      .then((response) => setCertificates(response.data.data))
      .catch((error) => showToast(error.message, 'error'))
      .finally(() => setLoading(false));
  }, [user, showToast]);

  async function download(certificate) {
    try {
      await downloadWithAuth(`/certificates/${certificate.student_id}/download?courseId=${certificate.course_id}`, `certificate-${certificate.course_id}.html`);
      showToast('Certificate downloaded');
    } catch (error) {
      showToast(error.message, 'error');
    }
  }

  if (loading) {
    return <Loader label="Loading certificates..." />;
  }

  return (
    <main className="page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Certificate download</p>
          <h1>Completed course certificates</h1>
        </div>
      </section>

      {!certificates.length ? <EmptyState title="No certificates yet" body="Complete all lessons and assignments in a course to generate a certificate." /> : null}

      <section className="course-grid">
        {certificates.map((certificate) => (
          <article className="course-card" key={certificate.id}>
            <Award size={28} />
            <h2>{certificate.course_title}</h2>
            <p>{certificate.category} - Issued {formatDate(certificate.issued_at)}</p>
            <Button onClick={() => download(certificate)}>
              <Download size={17} />
              Download Certificate
            </Button>
          </article>
        ))}
      </section>
    </main>
  );
}

