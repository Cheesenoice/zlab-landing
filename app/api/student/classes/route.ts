import { authorized, json, STUDENT } from '@/lib/api/http';
import { enrolledClasses, studentMaterials } from '@/lib/api/student';

export async function GET() {
  return authorized(STUDENT, (user) => {
    const materials = new Map<string, ReturnType<typeof studentMaterials>>();
    for (const material of studentMaterials(user.id, -1)) {
      const group = materials.get(material.class_id) ?? [];
      group.push(material);
      materials.set(material.class_id, group);
    }
    return json({
      classes: enrolledClasses(user.id).map((item) => ({ ...item, materials: materials.get(item.id) ?? [] })),
    });
  });
}
