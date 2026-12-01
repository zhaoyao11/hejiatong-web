pipeline {
    agent any

    environment {
        // ====== 改成你自己的信息 ======
        ACR_REGISTRY = "crpi-qscklujro9n4nsns.cn-chengdu.personal.cr.aliyuncs.com/dev-code/hejiatong-web"  // 你的ACR登录地址
        ACR_NAMESPACE = "dev-code"                       // 你创建的命名空间
        ACR_REPO = "hejiatong-web"                             // 你创建的镜像仓库名
        // ================================
        
        // 镜像完整名称，自动拼接，用构建号当版本
        IMAGE_FULL = "${ACR_REGISTRY}/${ACR_NAMESPACE}/${ACR_REPO}:${BUILD_NUMBER}"
    }

    stages {
        stage('1. 拉取最新代码') {
            steps {
                echo "开始拉取代码..."
                git branch: 'main', url: 'https://github.com/zhaoyao11/hejiatong-web.git'
            }
        }

        stage('2. 前端构建打包') {
            steps {
                echo "开始安装依赖并构建..."
                // 引用Jenkins全局配置的Node.js，名字要和配置里一致
                nodejs(nodeJSInstallationName: 'node18') {
                    sh 'npm install'
                    sh 'npm run build'
                }
            }
            post {
                success {
                    echo "✅ 构建完成，dist目录已生成"
                }
            }
        }

        stage('3. 构建Docker镜像') {
            steps {
                echo "开始构建镜像：${IMAGE_FULL}"
                sh 'docker build -t ${IMAGE_FULL} .'
            }
            post {
                success {
                    echo "✅ 镜像构建完成"
                }
            }
        }

        stage('4. 推送镜像到阿里云ACR') {
            steps {
                echo "开始推送镜像到仓库..."
                // 引用Jenkins里存的凭证，credentialsId 填你刚才设置的ID
                withCredentials([usernamePassword(
                    credentialsId: 'aliyun-acr-cred',
                    usernameVariable: 'ACR_USER',
                    passwordVariable: 'ACR_PWD'
                )]) {
                    sh '''
                        # 登录阿里云ACR
                        docker login ${ACR_REGISTRY} -u ${ACR_USER} -p ${ACR_PWD}
                        # 推送镜像
                        docker push ${IMAGE_FULL}
                    '''
                }
            }
            post {
                success {
                    echo "✅ 镜像推送成功！地址：${IMAGE_FULL}"
                }
            }
        }
    }

    post {
        always {
            // 构建完登出，清理凭证信息
            sh 'docker logout ${ACR_REGISTRY}'
        }
        failure {
            echo "❌ 流水线执行失败，请查看构建日志"
        }
    }
}
