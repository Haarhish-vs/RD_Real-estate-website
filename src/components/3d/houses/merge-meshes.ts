import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Moves one face of a box wall into its own mesh so its material can change later. */
export function splitBoxFace(mesh: THREE.Mesh, face: number): THREE.Mesh {
  const box = mesh.geometry;
  const indices = Array.from(box.index!.array);
  const faceGeometry = box.clone();
  faceGeometry.setIndex(indices.slice(face * 6, face * 6 + 6));
  faceGeometry.clearGroups();
  box.setIndex([...indices.slice(0, face * 6), ...indices.slice(face * 6 + 6)]);
  box.clearGroups();

  const result = new THREE.Mesh(faceGeometry, mesh.material);
  result.position.copy(mesh.position);
  result.rotation.copy(mesh.rotation);
  result.castShadow = mesh.castShadow;
  result.receiveShadow = mesh.receiveShadow;
  result.userData.plaster = true;
  return result;
}

/**
 * Replaces a group's direct meshes with one mesh per material and shadow setting.
 * Vertices keep their positions, so scaling or hiding the group looks as before.
 */
export function mergeGroupMeshes(group: THREE.Group) {
  const buckets = new Map<string, THREE.Mesh[]>();
  group.children.forEach((child) => {
    if (!(child instanceof THREE.Mesh) || child instanceof THREE.InstancedMesh) return;
    if (Array.isArray(child.material)) return;
    const key = [child.material.uuid, child.castShadow, child.receiveShadow, child.userData.plaster === true].join();
    const bucket = buckets.get(key);
    if (bucket) bucket.push(child);
    else buckets.set(key, [child]);
  });

  buckets.forEach((meshes) => {
    const parts = meshes.map((mesh) => {
      mesh.updateMatrix();
      const part = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      part.clearGroups();
      return part.applyMatrix4(mesh.matrix);
    });
    const geometry = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    if (!geometry) return;

    const [first] = meshes;
    const merged = new THREE.Mesh(geometry, first.material);
    merged.castShadow = first.castShadow;
    merged.receiveShadow = first.receiveShadow;
    merged.userData.plaster = first.userData.plaster;
    group.remove(...meshes);
    meshes.forEach((mesh) => mesh.geometry.dispose());
    group.add(merged);
  });
}
