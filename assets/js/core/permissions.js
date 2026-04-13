export async function queryPermissionState(permissionName) {
  if (!("permissions" in navigator) || !navigator.permissions.query) {
    return "prompt";
  }

  try {
    const result = await navigator.permissions.query({ name: permissionName });
    return result.state;
  } catch (error) {
    return "prompt";
  }
}

export function getGeoErrorMessage(error) {
  if (!error) return "定位失敗，請稍後重試。";

  switch (error.code) {
    case 1:
      return "定位權限被拒絕，請在瀏覽器設定中允許定位。";
    case 2:
      return "無法取得定位資訊，請確認目前網路與 GPS 訊號。";
    case 3:
      return "定位逾時，請移動到較空曠的位置後重試。";
    default:
      return error.message || "定位失敗，請稍後重試。";
  }
}

export function canUseCameraInput() {
  const input = document.createElement("input");
  input.setAttribute("type", "file");
  input.setAttribute("accept", "image/*");
  input.setAttribute("capture", "environment");
  return "capture" in input;
}
