/**
 * File export / save utility for UniApp.
 * Platform-adaptive: H5 uses download link, App uses plus.io, MP uses saveFile.
 */

/**
 * Save text content as a file.
 * @param {string} content - Text content to save
 * @param {string} filename - File name (without extension)
 * @param {string} ext - File extension (default: 'txt')
 * @returns {Promise<{path: string, success: boolean}>}
 */
export async function saveTextFile(content, filename = 'note', ext = 'txt') {
  const fullName = `${filename}.${ext}`;

  // #ifdef H5
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fullName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return { path: '', success: true };
  // #endif

  // #ifdef APP-PLUS
  return new Promise((resolve, reject) => {
    const basePath = plus.io.convertLocalFileSystemURL('_downloads');
    const filePath = `${basePath}/${fullName}`;
    plus.io.requestFileSystem(plus.io.PUBLIC_DOWNLOADS, (fs) => {
      fs.root.getFile(fullName, { create: true }, (fileEntry) => {
        fileEntry.createWriter((writer) => {
          writer.onwriteend = () => {
            resolve({ path: filePath, success: true });
          };
          writer.onerror = () => {
            reject(new Error('写入文件失败'));
          };
          writer.write(content);
        }, () => {
          // Fallback: try writing directly
          try {
            plus.io.writeFile(filePath, content);
            resolve({ path: filePath, success: true });
          } catch (e) {
            reject(new Error('无法创建文件'));
          }
        });
      }, () => reject(new Error('文件系统不可用')));
    }, () => reject(new Error('无法访问文件系统')));
  });
  // #endif

  // #ifdef MP-WEIXIN || MP-ALIPAY
  return new Promise((resolve, reject) => {
    const fs = uni.getFileSystemManager();
    const tmpPath = `${wx.env.USER_DATA_PATH}/${fullName}`;
    try {
      fs.writeFileSync(tmpPath, content, 'utf8');
      uni.shareFileMessage({
        filePath: tmpPath,
        fileName: fullName,
        success: () => resolve({ path: tmpPath, success: true }),
        fail: () => {
          // Fallback: just save locally
          uni.saveFile({
            tempFilePath: tmpPath,
            success: (res) => resolve({ path: res.savedFilePath, success: true }),
            fail: (err) => reject(err),
          });
        },
      });
    } catch (err) {
      reject(err);
    }
  });
  // #endif
}

/**
 * Export content as markdown file.
 */
export async function saveMarkdown(content, filename = 'note') {
  return saveTextFile(content, filename, 'md');
}

/**
 * Save image to device gallery / downloads.
 * @param {string} base64OrUrl - Base64 data URL or HTTP URL
 * @param {string} filename - File name
 * @returns {Promise<{path: string}>}
 */
export async function saveImage(base64OrUrl, filename = 'cover') {
  // #ifdef H5
  if (base64OrUrl.startsWith('data:')) {
    const a = document.createElement('a');
    a.href = base64OrUrl;
    a.download = `${filename}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return { path: '' };
  }
  // For URLs, open in new tab
  window.open(base64OrUrl, '_blank');
  return { path: '' };
  // #endif

  // #ifdef APP-PLUS
  return new Promise((resolve, reject) => {
    uni.downloadFile({
      url: base64OrUrl,
      success: (res) => {
        if (res.statusCode === 200) {
          plus.gallery.save(res.tempFilePath, () => {
            resolve({ path: res.tempFilePath });
          }, (err) => {
            // Gallery save failed, try file save
            uni.saveFile({
              tempFilePath: res.tempFilePath,
              success: (saveRes) => resolve({ path: saveRes.savedFilePath }),
              fail: () => resolve({ path: res.tempFilePath }),
            });
          });
        } else {
          reject(new Error('下载失败'));
        }
      },
      fail: (err) => reject(err),
    });
  });
  // #endif

  // #ifdef MP-WEIXIN || MP-ALIPAY
  return new Promise((resolve, reject) => {
    uni.saveImageToPhotosAlbum({
      filePath: base64OrUrl,
      success: () => resolve({ path: base64OrUrl }),
      fail: (err) => {
        // Might need permission
        if (err.errMsg?.includes('auth deny')) {
          uni.showModal({
            title: '需要相册权限',
            content: '请授权保存图片到相册的权限',
            success: (modalRes) => {
              if (modalRes.confirm) {
                uni.openSetting({});
              }
            },
          });
        }
        reject(err);
      },
    });
  });
  // #endif
}

/**
 * Share content via system share sheet.
 * @param {string} content - Text to share
 * @param {string} title - Share title (App only)
 */
export function shareContent(content, title = '分享笔记') {
  // #ifdef APP-PLUS
  uni.share({
    provider: 'weixin',
    type: 1,
    title: title,
    summary: content.slice(0, 100),
    success: () => {},
    fail: () => {},
  });
  // #endif

  // #ifdef MP-WEIXIN
  // Use button open-type="share" instead; this is a fallback
  uni.showToast({ title: '请使用右上角分享按钮', icon: 'none' });
  // #endif

  // #ifdef H5
  uni.setClipboardData({ data: content });
  uni.showToast({ title: '已复制到剪贴板', icon: 'none' });
  // #endif
}

/**
 * Copy text to clipboard (cross-platform wrapper).
 */
export async function copyToClipboard(text) {
  try {
    await uni.setClipboardData({ data: text });
    return true;
  } catch (err) {
    return false;
  }
}
