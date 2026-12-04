import SparkMD5 from 'spark-md5'

const MD5_CHUNK_SIZE = 2 * 1024 * 1024 // 2MB 分片读取

self.onmessage = (event) => {
    const { id, file } = event.data || {}
    if (!file) {
        self.postMessage({ id, error: '无效的文件对象' })
        return
    }

    const chunks = Math.ceil(file.size / MD5_CHUNK_SIZE) || 1
    let currentChunk = 0
    const spark = new SparkMD5.ArrayBuffer()
    const fileReader = new FileReader()

    const loadNext = () => {
        const start = currentChunk * MD5_CHUNK_SIZE
        const end = Math.min(start + MD5_CHUNK_SIZE, file.size)
        fileReader.readAsArrayBuffer(file.slice(start, end))
    }

    fileReader.onload = (e) => {
        try {
            spark.append(e.target.result)
            currentChunk++
            if (currentChunk < chunks) {
                loadNext()
            } else {
                self.postMessage({ id, md5: spark.end().toLowerCase() })
            }
        } catch (err) {
            self.postMessage({ id, error: err?.message || 'MD5 计算异常' })
        }
    }

    fileReader.onerror = () => {
        self.postMessage({ id, error: '文件读取失败' })
    }

    loadNext()
}
