import React, { useState } from 'react';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Send,
  CheckCircle,
  MessageCircle
} from 'lucide-react';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { brandConfig } from '../../../config/brand.config';
import styles from './ContactSection.module.css';

export const ContactSection: React.FC = () => {
  const whatsappPhone = brandConfig.contact.whatsappPhone.replace(/\D/g, '');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    reason: 'Necesito asesoramiento',
    message: ''
  });

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedLinks, setSubmittedLinks] = useState<{ whatsappUrl: string; mailtoUrl: string } | null>(null);

  const buildContactLinks = () => {
    const cleanName = formData.name.trim();
    const cleanPhone = formData.phone.trim();
    const cleanEmail = formData.email.trim();
    const cleanMessage = formData.message.trim();

    const bodyText = [
      `Hola ${brandConfig.name}, envío una consulta desde la web:`,
      '',
      `• Nombre: ${cleanName}`,
      `• Teléfono: ${cleanPhone}`,
      `• Email: ${cleanEmail}`,
      `• Motivo: ${formData.reason}`,
      '',
      `Mensaje:`,
      cleanMessage
    ].join('\n');

    const whatsappUrl = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(bodyText)}`;
    const subject = encodeURIComponent(`[Consulta Web] ${formData.reason} - ${cleanName}`);
    const mailtoUrl = `mailto:${brandConfig.contact.email}?subject=${subject}&body=${encodeURIComponent(bodyText)}`;

    return { whatsappUrl, mailtoUrl };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (
      !formData.name.trim() ||
      !formData.phone.trim() ||
      !formData.email.trim() ||
      !formData.message.trim()
    ) {
      setFormError('Por favor completa todos los campos obligatorios.');
      return;
    }

    const links = buildContactLinks();
    setSubmittedLinks(links);
    setIsSubmitted(true);
    window.open(links.whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <section className={styles.section} id="contacto">
      <div className={styles.container}>
        {/* Encabezado */}
        <div className={styles.header}>
          <div className={styles.tagBadge}>
            <Mail size={16} />
            <span>Canales de Contacto</span>
          </div>
          <h2 className={styles.title}>
            Estamos para <span className={styles.highlight}>asesorarte</span> en cada paso
          </h2>
          <p className={styles.subtitle}>
            ¿Deseas tasar tu inmueble, buscar una nueva propiedad o resolver cualquier inquietud?
            Escríbenos o contáctanos por cualquiera de nuestros canales oficiales.
          </p>
        </div>

        <div className={styles.grid}>
          {/* Columna Izquierda: Información de Contacto */}
          <div className={styles.infoCol}>
            <div className={styles.infoCard}>
              <h3 className={styles.infoCardTitle}>Información y Canales Directos</h3>

              <div className={styles.channelList}>
                {/* 1. Ubicación */}
                <div className={styles.channelItem}>
                  <div className={styles.channelIcon}>
                    <MapPin size={22} />
                  </div>
                  <div className={styles.channelDetails}>
                    <span className={styles.channelLabel}>Ubicación</span>
                    <span className={styles.channelValue}>{brandConfig.contact.location}</span>
                    <span className={styles.channelSub}>{brandConfig.contact.coverageArea}</span>
                  </div>
                </div>

                {/* 2. WhatsApp / Teléfono */}
                <a
                  href={`https://wa.me/${whatsappPhone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.channelItem}
                >
                  <div className={`${styles.channelIcon} ${styles.whatsappIconBg}`}>
                    <Phone size={22} />
                  </div>
                  <div className={styles.channelDetails}>
                    <span className={styles.channelLabel}>WhatsApp / Teléfono</span>
                    <span className={styles.channelValue}>{brandConfig.contact.phone}</span>
                  </div>
                </a>

                {/* 3. Correo Electrónico */}
                <a
                  href={`mailto:${brandConfig.contact.email}`}
                  className={styles.channelItem}
                >
                  <div className={styles.channelIcon}>
                    <Mail size={22} />
                  </div>
                  <div className={styles.channelDetails}>
                    <span className={styles.channelLabel}>Correo Electrónico</span>
                    <span className={styles.channelValue}>{brandConfig.contact.email}</span>
                    <span className={styles.channelSub}>Consultas generales y tasaciones</span>
                  </div>
                </a>

                {/* 4. Horario de Atención */}
                <div className={styles.channelItem}>
                  <div className={styles.channelIcon}>
                    <Clock size={22} />
                  </div>
                  <div className={styles.channelDetails}>
                    <span className={styles.channelLabel}>Horario de Atención</span>
                    <span className={styles.channelValue}>{brandConfig.contact.hours}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Columna Derecha: Formulario de Contacto */}
          <div className={styles.formCol}>
            <div className={styles.formCard}>
              <h3 className={styles.formTitle}>Envíanos tu Consulta</h3>
              <p className={styles.formDesc}>
                Completa el formulario y te derivaremos a nuestro canal oficial con el mensaje listo para enviar.
              </p>

              {isSubmitted && submittedLinks ? (
                <div className={styles.successBox}>
                  <CheckCircle size={48} className={styles.successIcon} />
                  <h4 className={styles.successTitle}>¡Consulta preparada con éxito!</h4>
                  <p className={styles.successMsg}>
                    Gracias por escribirnos, {formData.name.trim()}. Si no se abrió WhatsApp automáticamente, puedes enviar tu consulta ahora por cualquiera de estos canales:
                  </p>
                  <div className={styles.successActions}>
                    <a
                      href={submittedLinks.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.whatsappActionLink}
                    >
                      <MessageCircle size={18} />
                      <span>Abrir en WhatsApp</span>
                    </a>
                    <a
                      href={submittedLinks.mailtoUrl}
                      className={styles.emailActionLink}
                    >
                      <Mail size={18} />
                      <span>Enviar por Correo Electrónico</span>
                    </a>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsSubmitted(false);
                      setSubmittedLinks(null);
                      setFormError(null);
                      setFormData({
                        name: '',
                        email: '',
                        phone: '',
                        reason: 'Necesito asesoramiento',
                        message: ''
                      });
                    }}
                  >
                    Enviar otra consulta
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className={styles.form}>
                  {formError && <p className={styles.formError}>{formError}</p>}

                  <div className={styles.grid2}>
                    <Input
                      label="Nombre y Apellido *"
                      placeholder="Tu nombre completo"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                    <Input
                      label="Teléfono *"
                      type="tel"
                      placeholder="Ej: 11 2345-6789"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>

                  <div className={styles.grid2}>
                    <Input
                      label="Correo Electrónico *"
                      type="email"
                      placeholder="tu-email@ejemplo.com"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                    <Select
                      label="Motivo de la Consulta *"
                      options={[
                        { value: 'Necesito asesoramiento', label: 'Necesito asesoramiento' },
                        { value: 'Información por publicación', label: 'Información por publicación' },
                        { value: 'Quiero comprar/vender', label: 'Quiero comprar/vender' },
                        { value: 'Quiero alquilar mi propiedad', label: 'Quiero alquilar mi propiedad' },
                        { value: 'Quiero tasar mi propiedad', label: 'Quiero tasar mi propiedad' },
                        { value: 'Otro motivo', label: 'Otro motivo' }
                      ]}
                      value={formData.reason}
                      onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                    />
                  </div>

                  <div className={styles.textareaWrapper}>
                    <label htmlFor="contact-message" className={styles.label}>
                      Mensaje o detalle de tu búsqueda *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      placeholder="Cuéntanos qué tipo de inmueble buscas, zona de preferencia o cualquier consulta sobre una publicación..."
                      required
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className={styles.textarea}
                    />
                  </div>

                  <div className={styles.formButtons}>
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      leftIcon={<Send size={18} />}
                      className={styles.submitBtn}
                    >
                      Enviar Consulta por WhatsApp
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
