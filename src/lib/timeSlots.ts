import { businessConfig } from './businessConfig';

export interface AppointmentSlot {
  start_time: string; // "HH:MM:SS" o "HH:MM"
  end_time: string;
}

// Convierte "10:30" o "10:30:00" a minutos desde las 00:00 (ej: 630)
export function timeToMinutes(timeStr: string): number {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

// Convierte minutos desde las 00:00 (ej: 630) a "10:30"
export function minutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function getAvailableTimeSlots(
  dateStr: string, // "YYYY-MM-DD"
  serviceDurationMinutes: number,
  existingAppointments: AppointmentSlot[]
): string[] {
  // Verificar si el día de la semana está cerrado
  const [year, month, day] = dateStr.split('-').map(Number);
  const selectedDate = new Date(year, month - 1, day);
  if (businessConfig.schedule.closedDays.includes(selectedDate.getDay())) {
    return [];
  }

  const openMinutes = businessConfig.schedule.openHour * 60;
  const closeMinutes = businessConfig.schedule.closeHour * 60;
  const interval = businessConfig.schedule.slotIntervalMinutes;

  // Si el turno es hoy, calcular hora actual para no mostrar horarios que ya pasaron
  const now = new Date();
  const isToday =
    now.getFullYear() === year &&
    now.getMonth() === month - 1 &&
    now.getDate() === day;
  const currentMinutes = isToday ? now.getHours() * 60 + now.getMinutes() + 30 : 0; // +30 min de margen mínimo

  const occupiedRanges = existingAppointments.map((app) => ({
    start: timeToMinutes(app.start_time),
    end: timeToMinutes(app.end_time),
  }));

  const availableSlots: string[] = [];

  for (
    let slotStart = openMinutes;
    slotStart + serviceDurationMinutes <= closeMinutes;
    slotStart += interval
  ) {
    if (isToday && slotStart < currentMinutes) continue;

    const slotEnd = slotStart + serviceDurationMinutes;

    // Verificar si se pisa con algún turno existente
    const hasCollision = occupiedRanges.some(
      (occupied) => slotStart < occupied.end && slotEnd > occupied.start
    );

    if (!hasCollision) {
      availableSlots.push(minutesToTime(slotStart));
    }
  }

  return availableSlots;
}